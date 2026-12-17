import { kalamburyWords } from "@imprezownia/content";
import { MAX_BATCH, MAX_COORDS } from "@imprezownia/shared";
import { describe, expect, it } from "vitest";
import { DRAW_MS, kalambury, REVEAL_MS } from "../src/games/kalambury";
import type { GameCtx } from "../src/games/types";

const ctx = (ids = ["a", "b", "c"], offline: string[] = []): GameCtx => ({
  now: 1000,
  players: ids.map((id) => ({ id, connected: !offline.includes(id) })),
  hostId: "a",
  random: Math.random,
  used: new Set(),
});
const draw = (stroke: number, from: number, points: number[], round = 0) => ({
  type: "draw", round, stroke, from, pen: 0, points,
});

describe("kalambury", () => {
  it("hasło i rysunek na telefonie widzi tylko osoba rysująca", () => {
    const s = kalambury.init(ctx());
    const [drawer, other] = [s.order[0]!, s.order[1]!];
    expect(kalambury.playerView(s, drawer)).toMatchObject({ word: s.words[0]!.word, strokes: [] });
    expect(kalambury.playerView(s, other)).toMatchObject({ word: null, strokes: null });
    expect(kalambury.screenView(s)).toMatchObject({ word: null });
  });

  it("punkt dostaje pierwsza osoba, która wpisze hasło, także z literówką", () => {
    const s = kalambury.init(ctx());
    s.words[0] = { id: "x", word: "krokodyl", aliases: ["aligator"] };
    const [drawer, other] = [s.order[0]!, s.order[1]!];
    const guess = (who: string, text: string, now = 1000) =>
      kalambury.onAction(s, who, { type: "guess", round: 0, text }, { ...ctx(), now });
    expect(guess(drawer, "krokodyl")).toBe(false);
    expect(guess(other, "   ")).toBe(false);
    expect(guess(other, "jaszczurka")).toBe(true);
    expect(kalambury.playerView(s, other)).toMatchObject({ miss: "jaszczurka", word: null });
    expect(kalambury.playerView(s, drawer)).toMatchObject({ miss: null });
    expect(kalambury.screenView(s)).toMatchObject({ phase: "draw", guesses: [{ playerId: other, text: "jaszczurka" }] });
    expect(guess(other, "krokodyl", s.deadline + 1)).toBe(false);
    expect(guess(other, "Krokdyl")).toBe(true);
    expect(guess(other, "krokodyl")).toBe(false);
    expect([...kalambury.scores(s)]).toEqual([[other, 1]]);
    expect(kalambury.screenView(s)).toMatchObject({ phase: "reveal", word: "krokodyl", guesserId: other });
    kalambury.onTimer(s, ctx());
    expect(s).toMatchObject({ phase: "draw", round: 1, strokes: [], guesserId: null, misses: [] });
  });

  it("obok rysunku zostają tylko ostatnie strzały", () => {
    const s = kalambury.init(ctx());
    for (let i = 0; i < 9; i++)
      kalambury.onAction(s, s.order[1]!, { type: "guess", round: 0, text: `pudło ${i}` }, ctx());
    expect(kalambury.screenView(s)).toMatchObject({ guesses: [5, 6, 7, 8].map((id) => ({ id, text: `pudło ${id}` })) });
  });

  it("składa kreski z paczek, także powtórzonych, i pozwala je cofać", () => {
    const s = kalambury.init(ctx());
    const d = s.order[0]!;
    expect(kalambury.onAction(s, d, draw(0, 0, [1, 2, 3, 4]), ctx())).toBe("screen");
    kalambury.onAction(s, d, draw(0, 4, [5, 6]), ctx());
    kalambury.onAction(s, d, draw(0, 4, [5, 6, 7, 8]), ctx());
    expect(s.strokes[0]!.points).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(kalambury.onAction(s, d, draw(2, 0, [1, 1]), ctx())).toBe(false);
    expect(kalambury.onAction(s, d, draw(0, 20, [1, 1]), ctx())).toBe(false);
    expect(kalambury.onAction(s, d, draw(0, 0, [1]), ctx())).toBe(false);
    expect(kalambury.onAction(s, s.order[1]!, draw(0, 0, [1, 1]), ctx())).toBe(false);
    kalambury.onAction(s, d, draw(1, 0, [9, 9]), ctx());
    expect(kalambury.onAction(s, d, { type: "trim", round: 0, strokes: 1 }, ctx())).toBe("screen");
    expect(s.strokes).toHaveLength(1);
  });

  it("ogranicza wielkość rysunku", () => {
    const s = kalambury.init(ctx());
    const batch = Array<number>(MAX_BATCH).fill(5);
    let stroke = 0;
    while (kalambury.onAction(s, s.order[0]!, draw(stroke, 0, batch), ctx())) stroke++;
    expect(stroke).toBe(MAX_COORDS / MAX_BATCH);
  });

  it("każdy rysuje, a nieobecnych i usuniętych pomija", () => {
    const s = kalambury.init(ctx());
    expect(s.order).toHaveLength(6);
    expect(kalambury.timer(s)!.duration).toBe(DRAW_MS);
    kalambury.onTimer(s, ctx());
    expect(kalambury.timer(s)!.duration).toBe(REVEAL_MS);
    const gone = s.order[1]!;
    kalambury.onTimer(s, ctx(undefined, [gone]));
    expect(s.round).toBe(2);
    kalambury.onPlayersChanged(s, ctx(["a", "b", "c"].filter((id) => id !== s.order[2])));
    expect(s.phase).toBe("reveal");
    for (let i = 0; i < 20 && !kalambury.isDone(s); i++) kalambury.onTimer(s, ctx());
    expect(kalambury.isDone(s)).toBe(true);
    expect(kalambury.init(ctx(["a", "b", "c", "d", "e"])).order).toHaveLength(5);
  });

  it("hasła się nie powtarzają", () => {
    expect(new Set(kalamburyWords.map((w) => w.word)).size).toBe(kalamburyWords.length);
  });
});
