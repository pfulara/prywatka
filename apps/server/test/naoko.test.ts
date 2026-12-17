import { naokoQuestions } from "@imprezownia/content";
import { describe, expect, it } from "vitest";
import { naoko, QUESTION_MS, rankGuesses, ROUNDS } from "../src/games/naoko";
import type { GameCtx } from "../src/games/types";

const ctx = (over: Partial<GameCtx> = {}): GameCtx => ({
  now: 1000,
  players: ["a", "b"].map((id) => ({ id, connected: true })),
  hostId: "a",
  random: Math.random,
  used: new Set(),
  ...over,
});
const points = (guesses: Record<string, number>, answer = 100) =>
  Object.fromEntries(rankGuesses(new Map(Object.entries(guesses)), answer).map((r) => [r.playerId, r.points]));

describe("Na oko", () => {
  it("nagradza trzy najbliższe strzały, ale nie ostatni", () => {
    expect(points({ a: 90, b: 130, c: 160, d: 500, e: 900 })).toEqual({ a: 1000, b: 500, c: 250, d: 0, e: 0 });
    expect(points({ a: 90, b: 130 })).toEqual({ a: 1000, b: 0 });
    expect(points({ a: 90 })).toEqual({ a: 1000 });
    expect(points({})).toEqual({});
  });

  it("dzieli miejsce przy równej odległości i premiuje trafienie", () => {
    expect(points({ a: 90, b: 110, c: 150, d: 300 })).toEqual({ a: 1000, b: 1000, c: 250, d: 0 });
    expect(points({ a: 90, b: 110 })).toEqual({ a: 1000, b: 1000 });
    expect(points({ a: 100, b: 100, c: 1 })).toEqual({ a: 1500, b: 1500, c: 0 });
  });

  it("nie zdradza prawdy ani cudzych strzałów przed końcem", () => {
    const s = naoko.init(ctx());
    naoko.onAction(s, "a", { round: 0, guess: 987654 }, ctx());
    expect(naoko.screenView(s)).toMatchObject({ answer: null, guesses: [], answeredIds: ["a"] });
    expect(naoko.playerView(s, "b")).toMatchObject({ answer: null, myGuess: null, myPoints: null });
    expect(JSON.stringify([naoko.screenView(s), naoko.playerView(s, "b")])).not.toContain("987654");
  });

  it("przyjmuje jeden poprawny strzał na czas i odsłania po wszystkich", () => {
    const s = naoko.init(ctx());
    for (const guess of [-1, 1.5, 1e12, "5", null])
      expect(naoko.onAction(s, "a", { round: 0, guess }, ctx())).toBe(false);
    expect(naoko.onAction(s, "a", { round: 1, guess: 5 }, ctx())).toBe(false);
    expect(naoko.onAction(s, "a", { round: 0, guess: 5 }, ctx({ now: 2000 + QUESTION_MS }))).toBe(false);
    expect(naoko.onAction(s, "a", { round: 0, guess: s.questions[0]!.answer }, ctx())).toBe(true);
    expect(naoko.onAction(s, "a", { round: 0, guess: 6 }, ctx())).toBe(false);
    naoko.onAction(s, "b", { round: 0, guess: 999_999_999 }, ctx());
    expect(s.phase).toBe("reveal");
    expect(Object.fromEntries(naoko.scores(s))).toEqual({ a: 1500, b: 0 });
  });

  it("kończy się po wszystkich pytaniach, nawet bez strzałów", () => {
    const s = naoko.init(ctx());
    for (let i = 0; i < ROUNDS * 2; i++) naoko.onTimer(s, ctx());
    expect(naoko.isDone(s)).toBe(true);
  });

  it("ma spójne pytania", () => {
    expect(new Set(naokoQuestions.map((q) => q.id)).size).toBe(naokoQuestions.length);
    expect(new Set(naokoQuestions.map((q) => q.question)).size).toBe(naokoQuestions.length);
    expect(naokoQuestions.length).toBeGreaterThanOrEqual(100);
    for (const q of naokoQuestions) expect(/którym roku/.test(q.question), q.question).toBe(q.unit === "rok");
  });
});
