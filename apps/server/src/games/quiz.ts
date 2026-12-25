import { quizQuestions } from "@imprezownia/content";
import { quizAction } from "@imprezownia/shared";
import { pickUnused, shuffle } from "./pick";
import type { GameCtx, GameModule } from "./types";

export const ROUNDS = 10;
export const QUESTION_MS = 20_000;
export const REVEAL_MS = 7_000;

export interface Question {
  category: string;
  /** Zastępuje kategorię po odsłonięciu, gdy wcześniej byłaby podpowiedzią. */
  source?: string;
  image?: string;
  question: string;
  answers: string[];
  correct: number;
}
export interface QuizState {
  game: "quiz" | "cytaty" | "bajki";
  questions: Question[];
  round: number;
  phase: "question" | "reveal" | "done";
  deadline: number;
  picks: Map<string, { choice: number; points: number }>;
  totals: Map<string, number>;
}

/** 500 za poprawność i do 500 za szybkość. */
export function quizPoints(correct: boolean, msLeft: number, total = QUESTION_MS): number {
  if (!correct) return 0;
  const share = Math.min(1, Math.max(0, msLeft / total));
  return 500 + Math.round(500 * share);
}

function reveal(s: QuizState, ctx: GameCtx) {
  for (const [id, pick] of s.picks) s.totals.set(id, (s.totals.get(id) ?? 0) + pick.points);
  s.phase = "reveal";
  s.deadline = ctx.now + REVEAL_MS;
}

function revealIfEveryoneAnswered(s: QuizState, ctx: GameCtx) {
  if (s.phase !== "question") return;
  const present = ctx.players.filter((p) => p.connected);
  if (present.length > 0 && present.every((p) => s.picks.has(p.id))) reveal(s, ctx);
}

function common(s: QuizState) {
  const q = s.questions[s.round]!;
  const open = s.phase === "question";
  return {
    game: s.game,
    phase: open ? ("question" as const) : ("reveal" as const),
    round: s.round,
    rounds: s.questions.length,
    category: open ? q.category : (q.source ?? q.category),
    question: q.question,
    answers: q.answers,
    correct: open ? null : q.correct,
  };
}

/** Gra w pytania z gotowymi odpowiedziami; `draw` losuje pytania na jedną partię. */
export const quizGame = (id: QuizState["game"], draw: (ctx: GameCtx) => Question[]): GameModule<QuizState> => ({
  id,
  init(ctx) {
    return {
      game: id,
      questions: draw(ctx),
      round: 0,
      phase: "question",
      deadline: ctx.now + QUESTION_MS,
      picks: new Map(),
      totals: new Map(),
    };
  },
  onAction(s, playerId, raw, ctx) {
    const parsed = quizAction.safeParse(raw);
    if (!parsed.success || s.phase !== "question") return false;
    const { round, choice } = parsed.data;
    if (choice >= s.questions[s.round]!.answers.length) return false;
    if (round !== s.round || s.picks.has(playerId) || ctx.now > s.deadline) return false;
    const correct = choice === s.questions[s.round]!.correct;
    s.picks.set(playerId, { choice, points: quizPoints(correct, s.deadline - ctx.now) });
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
    s.picks = new Map();
    s.deadline = ctx.now + QUESTION_MS;
  },
  onPlayersChanged: revealIfEveryoneAnswered,
  timer(s) {
    if (s.phase === "done") return null;
    return { deadline: s.deadline, duration: s.phase === "question" ? QUESTION_MS : REVEAL_MS };
  },
  awaited: (s, ctx) =>
    s.phase === "question" ? { who: ctx.players.map((p) => p.id), moved: [...s.picks.keys()] } : null,
  isDone: (s) => s.phase === "done",
  scores: (s) => s.totals,
  screenView(s) {
    const open = s.phase === "question";
    return {
      ...common(s),
      image: s.questions[s.round]!.image ?? null,
      answeredIds: [...s.picks.keys()],
      picks: open ? [] : [...s.picks].map(([playerId, p]) => ({ playerId, ...p })),
      scores: Object.fromEntries(s.totals),
    };
  },
  playerView(s, playerId) {
    const pick = s.picks.get(playerId);
    return {
      ...common(s),
      myChoice: pick?.choice ?? null,
      myPoints: s.phase === "question" ? null : (pick?.points ?? 0),
      myTotal: s.totals.get(playerId) ?? 0,
    };
  },
});

export const quiz = quizGame("quiz", (ctx) =>
  pickUnused(quizQuestions, ROUNDS, ctx.used, ctx.random).map((q) => {
    const answers = shuffle(q.answers, ctx.random);
    return { ...q, answers, correct: answers.indexOf(q.answers[0]) };
  }),
);
