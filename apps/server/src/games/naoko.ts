import { naokoQuestions } from "@imprezownia/content";
import { naokoAction, type NaokoGuess } from "@imprezownia/shared";
import { pickUnused } from "./pick";
import type { GameCtx, GameModule } from "./types";

export const ROUNDS = 8;
export const QUESTION_MS = 30_000;
export const REVEAL_MS = 10_000;
const PRIZES = [1000, 500, 250];
const EXACT = 500;

export interface NaokoState {
  questions: typeof naokoQuestions;
  round: number;
  phase: "question" | "reveal" | "done";
  deadline: number;
  guesses: Map<string, number>;
  /** Wynik rundy od najbliższego strzału. */
  ranked: NaokoGuess[];
  totals: Map<string, number>;
}

/**
 * Układa strzały od najbliższego. Równie dalekie dzielą miejsce, a najdalszy nie dostaje nic,
 * chyba że wszyscy są równie blisko.
 */
export function rankGuesses(guesses: Map<string, number>, answer: number): NaokoGuess[] {
  const rows = [...guesses].map(([playerId, guess]) => ({ playerId, guess, off: Math.abs(guess - answer) }));
  rows.sort((a, b) => a.off - b.off);
  const worst = rows.at(-1)?.off;
  return rows.map(({ playerId, guess, off }) => {
    const place = rows.filter((x) => x.off < off).length;
    const prize = place > 0 && off === worst ? 0 : (PRIZES[place] ?? 0);
    return { playerId, guess, points: prize + (off === 0 ? EXACT : 0) };
  });
}

function reveal(s: NaokoState, ctx: GameCtx) {
  s.ranked = rankGuesses(s.guesses, s.questions[s.round]!.answer);
  for (const r of s.ranked) s.totals.set(r.playerId, (s.totals.get(r.playerId) ?? 0) + r.points);
  s.phase = "reveal";
  s.deadline = ctx.now + REVEAL_MS;
}

function revealIfEveryoneAnswered(s: NaokoState, ctx: GameCtx) {
  const present = ctx.players.filter((p) => p.connected);
  if (s.phase === "question" && present.length > 0 && present.every((p) => s.guesses.has(p.id))) reveal(s, ctx);
}

function common(s: NaokoState) {
  const q = s.questions[s.round]!;
  const open = s.phase === "question";
  return {
    game: "naoko" as const,
    phase: open ? ("question" as const) : ("reveal" as const),
    round: s.round,
    rounds: s.questions.length,
    question: q.question,
    unit: q.unit,
    answer: open ? null : q.answer,
  };
}

export const naoko: GameModule<NaokoState> = {
  id: "naoko",
  init: (ctx) => ({
    questions: pickUnused(naokoQuestions, ROUNDS, ctx.used, ctx.random),
    round: 0,
    phase: "question",
    deadline: ctx.now + QUESTION_MS,
    guesses: new Map(),
    ranked: [],
    totals: new Map(),
  }),
  onAction(s, playerId, raw, ctx) {
    const parsed = naokoAction.safeParse(raw);
    if (!parsed.success || s.phase !== "question") return false;
    const { round, guess } = parsed.data;
    if (round !== s.round || s.guesses.has(playerId) || ctx.now > s.deadline) return false;
    s.guesses.set(playerId, guess);
    revealIfEveryoneAnswered(s, ctx);
    return true;
  },
  onTimer(s, ctx) {
    if (s.phase === "question") return reveal(s, ctx);
    if (s.phase !== "reveal") return;
    if (s.round + 1 >= s.questions.length) {
      s.phase = "done";
      return;
    }
    s.round++;
    s.phase = "question";
    s.guesses = new Map();
    s.ranked = [];
    s.deadline = ctx.now + QUESTION_MS;
  },
  onPlayersChanged: revealIfEveryoneAnswered,
  timer(s) {
    if (s.phase === "done") return null;
    return { deadline: s.deadline, duration: s.phase === "question" ? QUESTION_MS : REVEAL_MS };
  },
  awaited: (s, ctx) =>
    s.phase === "question" ? { who: ctx.players.map((p) => p.id), moved: [...s.guesses.keys()] } : null,
  isDone: (s) => s.phase === "done",
  scores: (s) => s.totals,
  screenView: (s) => ({
    ...common(s),
    answeredIds: [...s.guesses.keys()],
    guesses: s.ranked,
    scores: Object.fromEntries(s.totals),
  }),
  playerView: (s, playerId) => ({
    ...common(s),
    myGuess: s.guesses.get(playerId) ?? null,
    myPoints: s.phase === "question" ? null : (s.ranked.find((r) => r.playerId === playerId)?.points ?? 0),
    myTotal: s.totals.get(playerId) ?? 0,
  }),
};
