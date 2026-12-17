import { emotkiPuzzles } from "@imprezownia/content";
import { describe, expect, it } from "vitest";
import { emotki, HALF_MS, makeHint, ROUNDS } from "../src/games/emotki";
import { solves } from "../src/games/match";
import type { GameCtx } from "../src/games/types";

const ctx = (over: Partial<GameCtx> = {}): GameCtx => ({
  now: 1000,
  players: ["a", "b"].map((id) => ({ id, connected: true })),
  hostId: "a",
  random: Math.random,
  used: new Set(),
  ...over,
});
const p = (answer: string, ...aliases: string[]) => ({ answer, aliases });

describe("Emotki", () => {
  it("uznaje całą odpowiedź, inne zapisy i literówkę, ale nie jej kawałek", () => {
    expect(solves("krol lew", p("Król Lew"))).toBe(true);
    expect(solves("król", p("Król Lew"))).toBe(false);
    expect(solves("kingkong", p("King Kong"))).toBe(true);
    expect(solves("Ghostbusters", p("Pogromcy duchów", "Ghostbusters"))).toBe(true);
    expect(solves("terminatro", p("Terminator"))).toBe(false);
    expect(solves("terminatr", p("Terminator"))).toBe(true);
    expect(solves("wróbel w garści lepszy niż gołąb", p("Lepszy wróbel w garści niż gołąb na dachu"))).toBe(true);
    expect(solves("wróbel", p("Lepszy wróbel w garści niż gołąb na dachu"))).toBe(false);
  });

  it("podpowiada pierwszą literę i długość", () => {
    expect(makeHint("Król Lew")).toBe("K___ ___");
    expect(makeHint("Nie ma dymu, bez ognia")).toBe("N__ __ ____, ___ _____");
    expect(makeHint("101 dalmatyńczyków")).toBe("1__ ______________");
  });

  it("pozwala próbować do skutku, a pudła pokazuje tylko ich autorowi", () => {
    const s = emotki.init(ctx());
    const { answer } = s.puzzles[0]!;
    expect(emotki.onAction(s, "a", { round: 0, text: "xyzzy" }, ctx())).toBe(true);
    expect(emotki.playerView(s, "a")).toMatchObject({ miss: "xyzzy", solved: false });
    expect(JSON.stringify([emotki.playerView(s, "b"), emotki.screenView(s)])).not.toContain("xyzzy");
    expect(emotki.onAction(s, "a", { round: 0, text: answer }, ctx())).toBe(true);
    expect(emotki.playerView(s, "a")).toMatchObject({ solved: true, miss: null, myPoints: 1000, answer: null });
    expect(emotki.onAction(s, "a", { round: 0, text: answer }, ctx())).toBe(false);
  });

  it("nie zdradza odpowiedzi, a podpowiedź daje dopiero w połowie", () => {
    const s = emotki.init(ctx());
    const { answer } = s.puzzles[0]!;
    const all = () => JSON.stringify([emotki.screenView(s), emotki.playerView(s, "a")]);
    expect(emotki.screenView(s)).toMatchObject({ hint: null, answer: null });
    expect(all()).not.toContain(answer);
    emotki.onTimer(s, ctx());
    expect(emotki.screenView(s)).toMatchObject({ phase: "hint", hint: makeHint(answer), answer: null });
    expect(all()).not.toContain(answer);
    emotki.onTimer(s, ctx());
    expect(emotki.screenView(s)).toMatchObject({ phase: "reveal", answer });
  });

  it("w drugiej połowie daje mniej punktów", () => {
    const s = emotki.init(ctx());
    const { answer } = s.puzzles[0]!;
    emotki.onAction(s, "a", { round: 0, text: answer }, ctx({ now: 1000 + HALF_MS / 2 }));
    emotki.onTimer(s, ctx({ now: 1000 + HALF_MS }));
    emotki.onAction(s, "b", { round: 0, text: answer }, ctx({ now: 1000 + HALF_MS * 1.5 }));
    expect(s.phase).toBe("reveal");
    expect(Object.fromEntries(emotki.scores(s))).toEqual({ a: 875, b: 625 });
  });

  it("kończy się po wszystkich zagadkach", () => {
    const s = emotki.init(ctx());
    for (let i = 0; i < ROUNDS * 3; i++) emotki.onTimer(s, ctx());
    expect(emotki.isDone(s)).toBe(true);
  });

  it("ma spójne zagadki: odpowiedź pasuje tylko do jednej", () => {
    expect(emotkiPuzzles.length).toBeGreaterThanOrEqual(150);
    expect(new Set(emotkiPuzzles.map((x) => x.emoji)).size).toBe(emotkiPuzzles.length);
    const size = (e: string) => [...new Intl.Segmenter().segment(e)].length;
    for (const x of emotkiPuzzles) {
      expect(size(x.emoji), x.answer).toBeLessThanOrEqual(5);
      for (const text of [x.answer, ...x.aliases])
        expect(emotkiPuzzles.filter((y) => solves(text, y)).map((y) => y.answer), text).toEqual([x.answer]);
    }
  });
});
