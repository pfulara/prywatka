import { quizQuestions } from "@imprezownia/content";
import { describe, expect, it } from "vitest";
import { pickUnused } from "../src/games/pick";
import { quiz, quizPoints, QUESTION_MS, REVEAL_MS, ROUNDS } from "../src/games/quiz";
import type { GameCtx } from "../src/games/types";

const ctx = (over: Partial<GameCtx> = {}): GameCtx => ({
  now: 1000,
  players: ["a", "b", "c"].map((id) => ({ id, connected: true })),
  hostId: "a",
  random: Math.random,
  used: new Set(),
  ...over,
});

describe("quiz", () => {
  it("punktuje poprawność i szybkość", () => {
    expect(quizPoints(true, QUESTION_MS)).toBe(1000);
    expect(quizPoints(true, 0)).toBe(500);
    expect(quizPoints(false, QUESTION_MS)).toBe(0);
  });

  it("nie zdradza odpowiedzi ani cudzych wyborów przed końcem pytania", () => {
    const s = quiz.init(ctx());
    quiz.onAction(s, "a", { round: 0, choice: 1 }, ctx());
    const player = quiz.playerView(s, "b");
    const screen = quiz.screenView(s) as { picks: unknown[]; correct: number | null };
    expect(player).toMatchObject({ correct: null, myChoice: null, myPoints: null });
    expect(screen.correct).toBeNull();
    expect(screen.picks).toEqual([]);
    expect(quiz.playerView(s, "a")).toMatchObject({ myChoice: 1, myPoints: null });
  });

  it("przyjmuje jedną odpowiedź, tylko na bieżące pytanie i o czasie", () => {
    const s = quiz.init(ctx());
    expect(quiz.onAction(s, "a", { round: 1, choice: 0 }, ctx())).toBe(false);
    expect(quiz.onAction(s, "a", { round: 0, choice: 7 }, ctx())).toBe(false);
    expect(quiz.onAction(s, "a", { round: 0, choice: 0 }, ctx({ now: 1e9 }))).toBe(false);
    expect(quiz.onAction(s, "a", { round: 0, choice: 0 }, ctx())).toBe(true);
    expect(quiz.onAction(s, "a", { round: 0, choice: 2 }, ctx())).toBe(false);
  });

  it("odsłania wynik, gdy odpowiedzieli wszyscy obecni", () => {
    const s = quiz.init(ctx());
    const choice = s.questions[0]!.correct;
    quiz.onAction(s, "a", { round: 0, choice }, ctx());
    quiz.onAction(s, "b", { round: 0, choice: (choice + 1) % 4 }, ctx());
    expect(s.phase).toBe("question");
    const players = ctx().players.map((p) => ({ ...p, connected: p.id !== "c" }));
    quiz.onPlayersChanged(s, ctx({ players }));
    expect(s.phase).toBe("reveal");
    expect(quiz.scores(s).get("a")).toBe(1000);
    expect(quiz.scores(s).get("b")).toBe(0);
  });

  it("kończy się po ostatnim pytaniu", () => {
    const s = quiz.init(ctx());
    expect(quiz.timer(s)!.duration).toBe(QUESTION_MS);
    for (let i = 0; i < ROUNDS; i++) {
      expect(quiz.isDone(s)).toBe(false);
      quiz.onTimer(s, ctx());
      expect(quiz.timer(s)!.duration).toBe(REVEAL_MS);
      quiz.onTimer(s, ctx());
    }
    expect(quiz.isDone(s)).toBe(true);
  });
});

describe("treści", () => {
  it("pytania mają unikalne id i cztery różne odpowiedzi", () => {
    expect(new Set(quizQuestions.map((q) => q.id)).size).toBe(quizQuestions.length);
    for (const q of quizQuestions) expect(new Set(q.answers).size).toBe(4);
  });

  it("nie powtarza treści, dopóki starcza puli", () => {
    const pool = Array.from({ length: 25 }, (_, i) => ({ id: String(i) }));
    const used = new Set<string>();
    const take = () => pickUnused(pool, 10, used, Math.random).map((x) => x.id);
    const first = [...take(), ...take()];
    expect(new Set(first).size).toBe(20);
    expect(new Set(take()).size).toBe(10);
  });
});
