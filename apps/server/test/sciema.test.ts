import { sciemaPrompts } from "@imprezownia/content";
import { LIE_MAX, normalizeAnswer } from "@imprezownia/shared";
import { describe, expect, it } from "vitest";
import {
  FOOL_POINTS,
  isTruth,
  REVEAL_MS,
  ROUNDS,
  sciema,
  TRUTH_POINTS,
  VOTE_MS,
  WRITE_MS,
} from "../src/games/sciema";
import type { GameCtx } from "../src/games/types";

const ctx = (over: Partial<GameCtx> = {}): GameCtx => ({
  now: 1000,
  players: ["a", "b", "c"].map((id) => ({ id, connected: true })),
  hostId: "a",
  random: Math.random,
  used: new Set(),
  ...over,
});
const lie = (text: string, round = 0) => ({ type: "lie", round, text });
const vote = (option: number, round = 0) => ({ type: "vote", round, option });

function voting(lies: Record<string, string>) {
  const s = sciema.init(ctx());
  for (const [id, text] of Object.entries(lies))
    expect(sciema.onAction(s, id, lie(text), ctx())).toBe(true);
  if (s.phase === "write") sciema.onTimer(s, ctx());
  expect(s.phase).toBe("vote");
  const at = (text: string) => s.options.findIndex((o) => o.text === text);
  return { s, at, truth: s.options.findIndex((o) => o.truth) };
}

describe("ściema", () => {
  it("punktuje prawdę i nabieranie innych", () => {
    const { s, at, truth } = voting({ a: "xxa", b: "xxb", c: "xxc" });
    sciema.onAction(s, "a", vote(truth), ctx());
    sciema.onAction(s, "b", vote(at("Xxa")), ctx());
    sciema.onAction(s, "c", vote(at("Xxa")), ctx());
    expect(s.phase).toBe("reveal");
    expect(sciema.scores(s).get("a")).toBe(TRUTH_POINTS + 2 * FOOL_POINTS);
    expect(sciema.scores(s).get("b") ?? 0).toBe(0);
    expect(sciema.playerView(s, "a")).toMatchObject({ result: { foundTruth: true, fooled: 2 } });
    expect(sciema.playerView(s, "b")).toMatchObject({ result: { points: 0, fooledBy: ["a"] } });
  });

  it("nie przyjmuje prawdy jako ściemy i mówi o tym tylko tej osobie", () => {
    const s = sciema.init(ctx());
    const { answer } = s.prompts[0]!;
    expect(sciema.onAction(s, "a", lie(` ${answer.toUpperCase()}. `), ctx())).toBe(true);
    expect(s.lies.size).toBe(0);
    expect(sciema.playerView(s, "a")).toMatchObject({ hitTruth: true, myLie: null });
    expect(sciema.playerView(s, "b")).toMatchObject({ hitTruth: false });
    sciema.onAction(s, "a", lie("xxa"), ctx());
    expect(sciema.playerView(s, "a")).toMatchObject({ hitTruth: false, myLie: "xxa" });
  });

  it("rozpoznaje prawdę z literówką, ale nie w krótkich słowach", () => {
    const prompt = { ...sciemaPrompts[0]!, answer: "jednorożec", aliases: ["nosa"] };
    for (const t of ["Jednorozec", "jednorżec", "jednorożecc", "jednorozek", "nosa"])
      expect(isTruth(t, prompt)).toBe(true);
    for (const t of ["kosa", "nosorożec", "jednooki"]) expect(isTruth(t, prompt)).toBe(false);
  });

  it("łączy identyczne ściemy i nie pozwala głosować na własną", () => {
    const { s, at } = voting({ a: "Żółw xx", b: "zolw XX", c: "xxc" });
    const shared = at("Żółw xx");
    expect(s.options[shared]!.authors).toEqual(["a", "b"]);
    expect(sciema.onAction(s, "a", vote(shared), ctx())).toBe(false);
    expect(sciema.onAction(s, "b", vote(shared), ctx())).toBe(false);
    expect(sciema.onAction(s, "c", vote(shared), ctx())).toBe(true);
    sciema.onTimer(s, ctx());
    expect([...sciema.scores(s)]).toEqual([["a", FOOL_POINTS], ["b", FOOL_POINTS]]);
  });

  it("dokłada ściemy Wodzireja, gdy brakuje odpowiedzi", () => {
    expect(voting({}).s.options).toHaveLength(4);
    expect(voting({ a: "xxa" }).s.options).toHaveLength(4);
  });

  it("nie zdradza prawdy ani autorów przed odsłonięciem", () => {
    const { s } = voting({ a: "xxa", b: "xxb", c: "xxc" });
    expect(sciema.screenView(s)).toMatchObject({ truth: null, reveal: [] });
    expect(sciema.playerView(s, "b")).toMatchObject({ truth: null, result: null });
    expect(JSON.stringify(sciema.playerView(s, "b"))).not.toMatch(/authors|"truth":true/);
    const fresh = sciema.init(ctx());
    sciema.onAction(fresh, "a", lie("xxa"), ctx());
    expect(JSON.stringify([sciema.screenView(fresh), sciema.playerView(fresh, "b")])).not.toContain("xxa");
  });

  it("odrzuca akcje spóźnione, powtórzone, puste i z innej fazy", () => {
    const s = sciema.init(ctx());
    expect(sciema.onAction(s, "a", lie("xxa", 1), ctx())).toBe(false);
    expect(sciema.onAction(s, "a", lie(" . "), ctx())).toBe(false);
    expect(sciema.onAction(s, "a", lie("x".repeat(LIE_MAX + 1)), ctx())).toBe(false);
    expect(sciema.onAction(s, "a", lie("xxa"), ctx({ now: 1e9 }))).toBe(false);
    expect(sciema.onAction(s, "a", vote(0), ctx())).toBe(false);
    expect(sciema.onAction(s, "a", lie("xxa"), ctx())).toBe(true);
    expect(sciema.onAction(s, "a", lie("inna"), ctx())).toBe(false);
    sciema.onTimer(s, ctx());
    expect(sciema.onAction(s, "a", vote(99), ctx())).toBe(false);
  });

  it("nie czeka na nieobecnych", () => {
    const s = sciema.init(ctx());
    sciema.onAction(s, "a", lie("xxa"), ctx());
    sciema.onAction(s, "b", lie("xxb"), ctx());
    expect(s.phase).toBe("write");
    const players = ctx().players.map((p) => ({ ...p, connected: p.id !== "c" }));
    sciema.onPlayersChanged(s, ctx({ players }));
    expect(s.phase).toBe("vote");
  });

  it("przechodzi przez wszystkie rundy do końca", () => {
    const s = sciema.init(ctx());
    for (let i = 0; i < ROUNDS; i++)
      for (const ms of [WRITE_MS, VOTE_MS, REVEAL_MS]) {
        expect(sciema.timer(s)!.duration).toBe(ms);
        sciema.onTimer(s, ctx());
      }
    expect(sciema.isDone(s)).toBe(true);
    expect(sciema.timer(s)).toBeNull();
  });

  it("ma poprawne treści: podpuchy nie są prawdą i nic się nie powtarza", () => {
    expect(new Set(sciemaPrompts.map((p) => p.id)).size).toBe(sciemaPrompts.length);
    for (const p of sciemaPrompts) {
      expect(new Set(p.decoys.map(normalizeAnswer)).size).toBe(3);
      for (const d of p.decoys) expect(isTruth(d, p), `${p.id}: ${d}`).toBe(false);
    }
  });
});
