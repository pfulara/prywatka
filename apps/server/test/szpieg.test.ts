import { szpiegContent } from "@imprezownia/content";
import { normalizeAnswer } from "@imprezownia/shared";
import { describe, expect, it } from "vitest";
import { solves } from "../src/games/match";
import { CLAIM_MS, szpieg } from "../src/games/szpieg";
import type { GameCtx } from "../src/games/types";
import { rankResults } from "../src/rooms/Room";

const ctx = (ids = ["a", "b", "c"], offline: string[] = []): GameCtx => ({
  now: 1000,
  players: ids.map((id) => ({ id, connected: !offline.includes(id) })),
  hostId: "a",
  random: Math.random,
  used: new Set(),
});
const start = () => {
  const s = szpieg.init(ctx());
  const act = (who: string, type: string, extra = {}) =>
    szpieg.onAction(s, who, { type, round: s.round, ...extra }, ctx());
  return { s, act, loyal: ["a", "b", "c"].find((id) => id !== s.spyId)! };
};

describe("szpieg", () => {
  it("daje miejsce wszystkim oprócz szpiega i nie zdradza kart na ekranie", () => {
    const { s } = start();
    const cards = ["a", "b", "c"].map((id) => (szpieg.playerView(s, id) as { place: string | null }).place);
    expect(cards.filter((c) => c === null)).toHaveLength(1);
    expect(cards.filter((c) => c === s.place.name)).toHaveLength(2);
    expect(szpieg.screenView(s)).toMatchObject({ truth: null });
    expect(JSON.stringify(szpieg.screenView(s))).not.toContain("spyId");
    expect(szpieg.playerView(s, s.spyId)).toMatchObject({ truth: null });
  });

  it("pytania idą po kolei, a przesuwa je tylko gospodarz i tylko raz", () => {
    const { s, act } = start();
    const asked = [s.queue[0]];
    expect(act("b", "next", { turn: 0 })).toBe(false);
    expect(act("a", "next", { turn: 0 })).toBe(true);
    expect(act("a", "next", { turn: 0 })).toBe(false);
    asked.push(s.queue[0]);
    act("a", "next", { turn: 1 });
    asked.push(s.queue[0]);
    expect(new Set(asked).size).toBe(3);
    act("a", "next", { turn: 2 });
    expect(s.queue[0]).toBe(asked[0]);
  });

  it("wskazany szpieg to punkt, a pomyłka odejmuje", () => {
    const { s, act, loyal } = start();
    const other = ["a", "b", "c"].find((id) => id !== loyal && id !== s.spyId)!;
    expect(act(loyal, "accuse", { playerId: s.spyId })).toBe(false);
    expect(act(loyal, "claim")).toBe(true);
    expect(s.claim).toMatchObject({ playerId: loyal, target: "spy" });
    expect(act(other, "claim")).toBe(false);
    expect(act(other, "accuse", { playerId: s.spyId })).toBe(false);
    expect(act(loyal, "accuse", { playerId: loyal })).toBe(false);
    expect(act(loyal, "accuse", { playerId: "obcy" })).toBe(false);
    expect(act(loyal, "place", { text: s.place.name })).toBe(false);
    expect(szpieg.screenView(s)).toMatchObject({ truth: null });
    expect(act(loyal, "accuse", { playerId: other })).toBe(true);
    expect(szpieg.screenView(s)).toMatchObject({
      phase: "result",
      delta: -1,
      claim: { suspectId: other },
      truth: { spyId: s.spyId, place: s.place.name },
    });
    expect(act("a", "accept")).toBe(false);
    expect(szpieg.scores(s).get(loyal)).toBe(-1);
    act("a", "again");
    expect(s).toMatchObject({ round: 1, phase: "question", claim: null, delta: null });
    const finder = ["a", "b", "c"].find((id) => id !== s.spyId)!;
    const before = szpieg.scores(s).get(finder) ?? 0;
    act(finder, "claim");
    act(finder, "accuse", { playerId: s.spyId });
    expect(szpieg.scores(s).get(finder)).toBe(before + 1);
    expect(act("a", "finish")).toBe(true);
    expect(szpieg.isDone(s)).toBe(true);
  });

  it("szpieg wpisuje miejsce, a synonim może zaliczyć gospodarz", () => {
    const { s, act } = start();
    s.place = szpiegContent.places.find((p) => p.name === "Komisariat policji")!;
    act(s.spyId, "claim");
    expect(act(s.spyId, "accuse", { playerId: "a" })).toBe(false);
    act(s.spyId, "place", { text: "komisariat policij" });
    expect(s).toMatchObject({ phase: "result", delta: -1 });
    expect(act("b", "accept")).toBe(false);
    expect(act("a", "accept")).toBe(true);
    expect(act("a", "accept")).toBe(false);
    expect(szpieg.scores(s).get(s.spyId)).toBe(1);
    act("a", "again");
    s.place = szpiegContent.places.find((p) => p.name === "Komisariat policji")!;
    const before = szpieg.scores(s).get(s.spyId) ?? 0;
    act(s.spyId, "claim");
    act(s.spyId, "place", { text: "Posterunek" });
    expect(szpieg.scores(s).get(s.spyId)).toBe(before + 1);
  });

  it("kto się zgłosi i milczy, traci punkt", () => {
    const { s, act, loyal } = start();
    expect(szpieg.timer(s)).toBeNull();
    act(loyal, "claim");
    expect(szpieg.timer(s)).toEqual({ deadline: 1000 + CLAIM_MS, duration: CLAIM_MS });
    szpieg.onTimer(s, ctx());
    expect(s).toMatchObject({ phase: "result", delta: -1 });
    expect(szpieg.timer(s)).toBeNull();
  });

  it("wpisane miejsce nie pasuje do dwóch kartek", () => {
    for (const p of szpiegContent.places)
      for (const text of [p.name, ...p.aliases]) {
        const hits = szpiegContent.places.filter((x) => solves(text, { answer: x.name, aliases: x.aliases }));
        expect(hits.map((x) => x.name), text).toEqual([p.name]);
      }
  });

  it("pomyłkę można wycofać przed odsłonięciem kart", () => {
    const { s, act } = start();
    act("b", "claim");
    expect(act("b", "cancel")).toBe(false);
    expect(act("a", "cancel")).toBe(true);
    expect(s).toMatchObject({ phase: "question", claim: null });
  });

  it("radzi sobie z wyjściem graczy", () => {
    const { s, loyal } = start();
    const asked = s.queue[0]!;
    szpieg.onPlayersChanged(s, ctx(undefined, [asked]));
    expect(s.queue[0]).not.toBe(asked);
    szpieg.onAction(s, loyal, { type: "claim", round: 0 }, ctx());
    szpieg.onPlayersChanged(s, ctx(["a", "b", "c"].filter((id) => id !== loyal)));
    expect(s.phase).toBe("question");
    const rest = ["a", "b", "c"].filter((id) => id !== s.spyId);
    szpieg.onPlayersChanged(s, ctx(rest));
    expect(s.round).toBe(1);
    expect(rest).toContain(s.spyId);
  });

  it("ujemny wynik nie psuje rankingu wieczoru", () => {
    const rows = rankResults(["a", "b", "c"], new Map([["a", 2], ["b", -3]]));
    expect(rows.map((r) => [r.playerId, r.points])).toEqual([["a", 100], ["c", 0], ["b", 0]]);
  });

  it("pytania nie zawierają nazwy miejsca", () => {
    for (const p of szpiegContent.places)
      for (const q of p.questions)
        for (const word of normalizeAnswer(p.name).split(" ").filter((w) => w.length > 3))
          expect(normalizeAnswer(q), p.name).not.toContain(word);
  });
});
