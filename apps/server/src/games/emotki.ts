import { emotkiPuzzles } from "@imprezownia/content";
import { emotkiAction } from "@imprezownia/shared";
import { solves } from "./match";
import { pickUnused } from "./pick";
import { quizPoints } from "./quiz";
import type { GameCtx, GameModule } from "./types";

export const ROUNDS = 10;
/** Zagadka ma dwie takie połowy; w drugiej jest podpowiedź. */
export const HALF_MS = 15_000;
export const REVEAL_MS = 7_000;

export interface EmotkiState {
  puzzles: typeof emotkiPuzzles;
  round: number;
  phase: "question" | "hint" | "reveal" | "done";
  deadline: number;
  solved: Map<string, number>;
  misses: Map<string, string>;
  totals: Map<string, number>;
}

/** „Król Lew” → „K___ ___”. */
export const makeHint = (answer: string) => answer[0] + answer.slice(1).replace(/[\p{L}\p{N}]/gu, "_");

function reveal(s: EmotkiState, ctx: GameCtx) {
  for (const [id, points] of s.solved) s.totals.set(id, (s.totals.get(id) ?? 0) + points);
  s.phase = "reveal";
  s.deadline = ctx.now + REVEAL_MS;
}

const open = (s: EmotkiState) => s.phase === "question" || s.phase === "hint";

function revealIfEveryoneSolved(s: EmotkiState, ctx: GameCtx) {
  const present = ctx.players.filter((p) => p.connected);
  if (open(s) && present.length > 0 && present.every((p) => s.solved.has(p.id))) reveal(s, ctx);
}

function common(s: EmotkiState) {
  const p = s.puzzles[s.round]!;
  return {
    game: "emotki" as const,
    phase: s.phase === "done" ? ("reveal" as const) : s.phase,
    round: s.round,
    rounds: s.puzzles.length,
    category: p.category,
    emoji: p.emoji,
    hint: s.phase === "hint" ? makeHint(p.answer) : null,
    answer: open(s) ? null : p.answer,
  };
}

export const emotki: GameModule<EmotkiState> = {
  id: "emotki",
  init: (ctx) => ({
    puzzles: pickUnused(emotkiPuzzles, ROUNDS, ctx.used, ctx.random),
    round: 0,
    phase: "question",
    deadline: ctx.now + HALF_MS,
    solved: new Map(),
    misses: new Map(),
    totals: new Map(),
  }),
  onAction(s, playerId, raw, ctx) {
    const parsed = emotkiAction.safeParse(raw);
    if (!parsed.success || !open(s)) return false;
    const { round, text } = parsed.data;
    if (round !== s.round || s.solved.has(playerId) || ctx.now > s.deadline) return false;
    if (!solves(text, s.puzzles[s.round]!)) {
      s.misses.set(playerId, text);
      return true;
    }
    const left = s.deadline - ctx.now + (s.phase === "question" ? HALF_MS : 0);
    s.solved.set(playerId, quizPoints(true, left, HALF_MS * 2));
    s.misses.delete(playerId);
    revealIfEveryoneSolved(s, ctx);
    return true;
  },
  onTimer(s, ctx) {
    if (s.phase === "question") {
      s.phase = "hint";
      s.deadline = ctx.now + HALF_MS;
      return;
    }
    if (s.phase === "hint") return reveal(s, ctx);
    if (s.phase !== "reveal") return;
    if (s.round + 1 >= s.puzzles.length) {
      s.phase = "done";
      return;
    }
    s.round++;
    s.phase = "question";
    s.solved = new Map();
    s.misses = new Map();
    s.deadline = ctx.now + HALF_MS;
  },
  onPlayersChanged: revealIfEveryoneSolved,
  timer(s) {
    if (s.phase === "done") return null;
    return { deadline: s.deadline, duration: s.phase === "reveal" ? REVEAL_MS : HALF_MS };
  },
  /** Dopiero przy podpowiedzi, bo wcześniej zagadka ma jeszcze pół czasu. Pudło to też próba. */
  awaited: (s, ctx) =>
    s.phase === "hint"
      ? { who: ctx.players.map((p) => p.id), moved: [...s.solved.keys(), ...s.misses.keys()] }
      : null,
  isDone: (s) => s.phase === "done",
  scores: (s) => s.totals,
  screenView: (s) => ({
    ...common(s),
    answeredIds: [...s.solved.keys()],
    picks: s.phase === "reveal" ? [...s.solved].map(([playerId, points]) => ({ playerId, points })) : [],
    scores: Object.fromEntries(s.totals),
  }),
  playerView: (s, playerId) => ({
    ...common(s),
    solved: s.solved.has(playerId),
    miss: s.misses.get(playerId) ?? null,
    myPoints: s.solved.get(playerId) ?? (open(s) ? null : 0),
    myTotal: s.totals.get(playerId) ?? 0,
  }),
};
