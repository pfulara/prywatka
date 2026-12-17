import { REFLEKS_IDS, type RefleksId } from "@imprezownia/shared";
import { describe, expect, it } from "vitest";
import { rankResults, refleks } from "../src/games/refleks";
import type { GameCtx } from "../src/games/types";

const ctx = (over: Partial<GameCtx> = {}): GameCtx => ({
  now: 1000,
  players: ["a", "b"].map((id) => ({ id, connected: true })),
  hostId: "a",
  random: Math.random,
  used: new Set(),
  ...over,
});
const points = (event: RefleksId, values: Record<string, number | null>, table = 0) =>
  Object.fromEntries(rankResults(event, new Map(Object.entries(values)), table).map((r) => [r.playerId, r.points]));
const start = (event: RefleksId) => {
  const s = refleks.init(ctx());
  s.events[0] = event;
  refleks.onTimer(s, ctx());
  return s;
};

describe("Refleks", () => {
  it("ustawia wyniki we właściwą stronę", () => {
    expect(points("zielone", { a: 200, b: 300, c: 250 })).toEqual({ a: 1000, c: 500, b: 0 });
    expect(points("mlocka", { a: 40, b: 60 })).toEqual({ b: 1000, a: 0 });
    expect(points("piec", { a: 4900, b: 5300, c: 5050 })).toEqual({ c: 1000, a: 500, b: 0 });
    expect(points("kolor", { a: -3, b: 0 })).toEqual({ b: 1000, a: 0 });
  });

  it("dzieli miejsce przy remisie, a falstart nie dostaje nic", () => {
    expect(points("piec", { a: 4900, b: 5100, c: 9000 })).toEqual({ a: 1000, b: 1000, c: 0 });
    expect(points("zielone", { a: null, b: 300 })).toEqual({ b: 1000, a: 0 });
    expect(points("zielone", { a: null, b: null })).toEqual({ a: 0, b: 0 });
    expect(points("intruz", { a: 9000 })).toEqual({ a: 1000 });
  });

  it("liczy też tych, którzy nie skończyli", () => {
    expect(points("intruz", { a: 5000, b: 9000 }, 3)).toEqual({ a: 1000, b: 500 });
  });

  it("odrzuca wyniki niemożliwe, podwójne i poza konkurencją", () => {
    const s = start("zielone");
    for (const value of [79, 10_001, 200.5, "200"]) expect(refleks.onAction(s, "a", { round: 0, value }, ctx())).toBe(false);
    expect(refleks.onAction(s, "a", { round: 1, value: 200 }, ctx())).toBe(false);
    expect(refleks.onAction(s, "a", { round: 0, value: 200 }, ctx())).toBe(true);
    expect(refleks.onAction(s, "a", { round: 0, value: 100 }, ctx())).toBe(false);
    refleks.onAction(s, "b", { round: 0, value: null }, ctx());
    expect(s.phase).toBe("reveal");
    expect(refleks.onAction(s, "b", { round: 0, value: 100 }, ctx())).toBe(false);
    expect(refleks.playerView(s, "a")).toMatchObject({ myPlace: 1, myPoints: 1000 });
  });

  it("losuje poprawne plansze, a układ zdradza dopiero na starcie", () => {
    for (let i = 0; i < 200; i++) {
      const { board } = refleks.init(ctx());
      expect([...board.order].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      for (const c of board.crowds) expect(c.base).not.toBe(c.odd);
      expect(Math.max(...board.words.flatMap((w) => [w.word, w.ink]))).toBeLessThan(4);
    }
    expect(refleks.playerView(refleks.init(ctx()), "a")).toMatchObject({ phase: "ready", board: null });
  });

  it("rozgrywa każdą konkurencję raz", () => {
    const s = refleks.init(ctx());
    expect([...s.events].sort()).toEqual([...REFLEKS_IDS].sort());
    for (let i = 0; i < REFLEKS_IDS.length * 3; i++) refleks.onTimer(s, ctx());
    expect(refleks.isDone(s)).toBe(true);
  });
});
