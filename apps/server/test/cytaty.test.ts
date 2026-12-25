import { cytaty as quotes } from "@imprezownia/content";
import { describe, expect, it } from "vitest";
import { cytaty, drawQuotes, toQuestion } from "../src/games/cytaty";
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
const seriesOf = (title: string) => quotes.find((q) => q.title === title)!.series ?? title;

describe("cytaty z filmów", () => {
  it("każdy cytat ma cztery różne tytuły z tej samej grupy i z różnych serii", () => {
    for (const quote of quotes) {
      const q = toQuestion(quote, Math.random);
      expect(q.answers[q.correct]).toBe(quote.title);
      expect(new Set(q.answers.map(seriesOf)).size).toBe(4);
      for (const title of q.answers) expect(quotes.some((x) => x.title === title && x.group === quote.group)).toBe(true);
    }
  });

  it("w partii żadna seria się nie powtarza, a kolejne partie mają nowe cytaty", () => {
    const c = ctx();
    const games = Array.from({ length: 10 }, () => drawQuotes(c));
    for (const g of games) {
      expect(g).toHaveLength(ROUNDS);
      expect(new Set(g.map((q) => seriesOf(q.answers[q.correct]!))).size).toBe(ROUNDS);
    }
    expect(new Set(games.flat().map((q) => q.question)).size).toBe(ROUNDS * 10);
  });

  it("gra jak quiz, ale pod własną nazwą, i nie zdradza odpowiedzi", () => {
    const s = cytaty.init(ctx());
    expect(cytaty.playerView(s, "a")).toMatchObject({ game: "cytaty", correct: null });
    expect(cytaty.screenView(s)).toMatchObject({ game: "cytaty", correct: null, rounds: ROUNDS });
    const choice = s.questions[0]!.correct;
    cytaty.onAction(s, "a", { round: 0, choice }, ctx());
    cytaty.onAction(s, "b", { round: 0, choice: (choice + 1) % 4 }, ctx());
    expect(cytaty.scores(s).get("a")).toBe(1000);
    expect(cytaty.scores(s).get("b")).toBe(0);
  });

  it("cytaty są unikalne i nie zawierają swojego tytułu", () => {
    expect(new Set(quotes.map((q) => q.id)).size).toBe(quotes.length);
    expect(new Set(quotes.map((q) => q.quote)).size).toBe(quotes.length);
    for (const q of quotes) expect(q.quote.toLowerCase()).not.toContain(q.title.toLowerCase());
  });
});
