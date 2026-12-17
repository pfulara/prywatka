import { melodie } from "@imprezownia/content";
import { describe, expect, it } from "vitest";
import { melodia, PER_SERIES, QUESTION_MS, SERIES } from "../src/games/melodia";
import type { GameCtx } from "../src/games/types";

const used = new Set<string>();
const ctx = (over: Partial<GameCtx> = {}): GameCtx => ({
  now: 1000,
  players: ["a", "b"].map((id) => ({ id, connected: true })),
  hostId: "a",
  random: Math.random,
  used,
  ...over,
});
const start = () => {
  const s = melodia.init(ctx());
  for (const id of ["a", "b"]) melodia.onAction(s, id, { type: "vote", round: 0, choice: 1 }, ctx());
  return s;
};

describe("Co to za nuta?", () => {
  it("gra kategorię z największą liczbą głosów", () => {
    const s = melodia.init(ctx());
    const wanted = s.categories[1];
    expect(melodia.onAction(s, "a", { type: "vote", round: 0, choice: 1 }, ctx())).toBe(true);
    expect(melodia.onAction(s, "a", { type: "vote", round: 0, choice: 2 }, ctx())).toBe(false);
    expect(melodia.onAction(s, "b", { type: "vote", round: 0, choice: 19 }, ctx())).toBe(false);
    melodia.onTimer(s, ctx());
    expect(s).toMatchObject({ phase: "ready", category: wanted });
    expect(s.categories).not.toContain(wanted);
  });

  it("nie zdradza utworu: telefon nie zna fragmentu, a nikt odpowiedzi", () => {
    const s = start();
    const url = s.songs[0]!.url;
    expect(melodia.screenView(s)).toMatchObject({ clip: url, answers: [], correct: null });
    expect(melodia.playerView(s, "a")).toMatchObject({ answers: [], correct: null });
    melodia.onTimer(s, ctx());
    melodia.onAction(s, "a", { type: "answer", round: 0, choice: 2 }, ctx());
    expect(melodia.screenView(s)).toMatchObject({ phase: "question", correct: null, picks: [] });
    expect(JSON.stringify(melodia.playerView(s, "b"))).not.toContain(url);
    expect(melodia.playerView(s, "b")).toMatchObject({ correct: null, myChoice: null });
  });

  it("punktuje poprawność i czas", () => {
    const s = start();
    expect(melodia.onAction(s, "a", { type: "answer", round: 0, choice: 0 }, ctx())).toBe(false);
    melodia.onTimer(s, ctx());
    const choice = s.songs[0]!.correct;
    melodia.onAction(s, "a", { type: "answer", round: 0, choice }, ctx());
    melodia.onAction(s, "b", { type: "answer", round: 0, choice }, ctx({ now: 1000 + QUESTION_MS / 2 }));
    expect(s.phase).toBe("reveal");
    expect([...melodia.scores(s).values()]).toEqual([1000, 750]);
  });

  it("gra dwie serie z osobnym głosowaniem, bez powtórek", () => {
    const s = melodia.init(ctx());
    const heard: string[] = [];
    const categories: string[] = [];
    let votes = 0;
    while (!melodia.isDone(s)) {
      if (s.phase === "vote") votes++;
      if (s.phase === "question") {
        const { url, answers } = s.songs[s.round % PER_SERIES]!;
        heard.push(url);
        categories.push(s.category);
        expect(new Set(answers).size).toBe(4);
      }
      melodia.onTimer(s, ctx());
    }
    expect(votes).toBe(SERIES);
    expect(new Set(heard).size).toBe(SERIES * PER_SERIES);
    expect(new Set(categories).size).toBe(SERIES);
  });

  it("ma spójną listę utworów", () => {
    expect(new Set(melodie.map((m) => m.id)).size).toBe(melodie.length);
    expect(new Set(melodie.map((m) => m.url)).size).toBe(melodie.length);
    const names = [...new Set(melodie.map((m) => m.category))];
    expect(names).toHaveLength(10);
    // Po kilku partiach w jednej kategorii wciąż mają być nowe utwory.
    for (const name of names)
      expect(melodie.filter((m) => m.category === name).length, name).toBeGreaterThanOrEqual(PER_SERIES * 4);
  });
});
