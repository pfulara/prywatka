import { postacie } from "@imprezownia/content";
import { describe, expect, it } from "vitest";
import { bajki, drawCharacters, NAMES, toQuestion } from "../src/games/bajki";
import { ROUNDS } from "../src/games/quiz";
import type { GameCtx } from "../src/games/types";

const ctx = (over: Partial<GameCtx> = {}): GameCtx => ({
  now: 1000,
  players: ["a", "b"].map((id) => ({ id, connected: true })),
  hostId: "a",
  random: Math.random,
  used: new Set(),
  ...over,
});

describe("postacie z bajek", () => {
  it("każda postać ma trzy różne imiona z tej samej grupy", () => {
    for (const p of postacie) {
      const q = toQuestion(p, Math.random);
      expect(q.answers[q.correct]).toBe(p.name);
      expect(new Set(q.answers).size).toBe(NAMES);
      for (const name of q.answers) expect(postacie.find((x) => x.name === name)!.group).toBe(p.group);
    }
  });

  it("w partii każda bajka pada raz, a kolejne partie mają nowe postacie", () => {
    const c = ctx();
    const games = Array.from({ length: 4 }, () => drawCharacters(c));
    for (const g of games) expect(new Set(g.map((q) => q.source)).size).toBe(ROUNDS);
    expect(new Set(games.flat().map((q) => q.image)).size).toBe(ROUNDS * 4);
  });

  it("przed końcem rundy nie zdradza imienia, bajki ani telefonom obrazka", () => {
    const s = bajki.init(ctx());
    const { source, image, correct } = s.questions[0]!;
    const phone = () => JSON.stringify(bajki.playerView(s, "a"));
    expect(bajki.screenView(s)).toMatchObject({ game: "bajki", image, correct: null, category: "Postacie z bajek" });
    expect(bajki.playerView(s, "a")).toMatchObject({ game: "bajki", correct: null, category: "Postacie z bajek" });
    expect(phone()).not.toContain(image);
    bajki.onTimer(s, ctx());
    expect(bajki.screenView(s)).toMatchObject({ correct, category: source });
    expect(phone()).not.toContain(image);
  });

  it("odrzuca czwartą odpowiedź, bo są tylko trzy", () => {
    const s = bajki.init(ctx());
    expect(bajki.onAction(s, "a", { round: 0, choice: 3 }, ctx())).toBe(false);
    expect(bajki.onAction(s, "a", { round: 0, choice: s.questions[0]!.correct }, ctx())).toBe(true);
    expect(bajki.playerView(s, "a")).toMatchObject({ myPoints: null });
    bajki.onTimer(s, ctx());
    expect(bajki.playerView(s, "a")).toMatchObject({ myPoints: 1000 });
  });

  it("id, imiona i obrazki są unikalne", () => {
    expect(postacie.length).toBeGreaterThanOrEqual(100);
    for (const key of ["id", "name", "url"] as const)
      expect(new Set(postacie.map((p) => p[key])).size).toBe(postacie.length);
  });
});
