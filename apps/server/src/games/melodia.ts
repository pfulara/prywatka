import { melodie } from "@imprezownia/content";
import { melodiaAction } from "@imprezownia/shared";
import { pickUnused, shuffle } from "./pick";
import { quizPoints } from "./quiz";
import type { GameCtx, GameModule } from "./types";

/** Przed każdą serią stół wybiera kategorię. */
export const SERIES = 2;
export const PER_SERIES = 5;
export const VOTE_MS = 15_000;
/** Chwila ciszy, w której ekran wczytuje fragment. */
export const READY_MS = 3_500;
export const QUESTION_MS = 15_000;
export const REVEAL_MS = 8_000;

const CATEGORIES = [...new Set(melodie.map((m) => m.category))];
const DURATION = { vote: VOTE_MS, ready: READY_MS, question: QUESTION_MS, reveal: REVEAL_MS, done: 0 };

interface Song {
  url: string;
  answers: string[];
  correct: number;
}
export interface MelodiaState {
  phase: "vote" | "ready" | "question" | "reveal" | "done";
  round: number;
  categories: string[];
  category: string;
  /** Utwory bieżącej serii. */
  songs: Song[];
  deadline: number;
  votes: Map<string, number>;
  picks: Map<string, { choice: number; points: number }>;
  totals: Map<string, number>;
}

const label = (m: { artist: string; title: string }) => `${m.title} – ${m.artist}`;

function enter(s: MelodiaState, phase: MelodiaState["phase"], ctx: GameCtx) {
  s.phase = phase;
  s.deadline = ctx.now + DURATION[phase];
}

/** Wygrywa kategoria z największą liczbą głosów, a przy remisie lub ciszy decyduje los. */
function closeVote(s: MelodiaState, ctx: GameCtx) {
  const counts = tally(s);
  const top = Math.max(...counts);
  const best = s.categories.filter((_, i) => counts[i] === top);
  s.category = best[Math.floor(ctx.random() * best.length)]!;
  s.categories = s.categories.filter((c) => c !== s.category);
  const pool = melodie.filter((m) => m.category === s.category);
  s.songs = pickUnused(pool, PER_SERIES, ctx.used, ctx.random).map((song) => {
    const others = shuffle(pool.filter((m) => m.id !== song.id && m.title !== song.title), ctx.random).slice(0, 3);
    const answers = shuffle([song, ...others].map(label), ctx.random);
    return { url: song.url, answers, correct: answers.indexOf(label(song)) };
  });
  s.picks = new Map();
  enter(s, "ready", ctx);
}

const tally = (s: MelodiaState) => s.categories.map((_, i) => [...s.votes.values()].filter((v) => v === i).length);
const song = (s: MelodiaState) => s.songs[s.round % PER_SERIES]!;

function reveal(s: MelodiaState, ctx: GameCtx) {
  for (const [id, p] of s.picks) s.totals.set(id, (s.totals.get(id) ?? 0) + p.points);
  enter(s, "reveal", ctx);
}

function closeIfEveryoneAnswered(s: MelodiaState, ctx: GameCtx) {
  const done = s.phase === "vote" ? s.votes : s.phase === "question" ? s.picks : null;
  const present = ctx.players.filter((p) => p.connected);
  if (!done || !present.length || !present.every((p) => done.has(p.id))) return;
  if (s.phase === "vote") closeVote(s, ctx);
  else reveal(s, ctx);
}

function common(s: MelodiaState) {
  const heard = s.phase === "question" || s.phase === "reveal";
  return {
    game: "melodia" as const,
    phase: s.phase === "done" ? ("reveal" as const) : s.phase,
    round: s.round,
    rounds: SERIES * PER_SERIES,
    categories: s.phase === "vote" ? s.categories : [],
    category: s.category,
    answers: heard ? song(s).answers : [],
    correct: s.phase === "reveal" ? song(s).correct : null,
  };
}

export const melodia: GameModule<MelodiaState> = {
  id: "melodia",
  init: (ctx) => ({
    phase: "vote",
    round: 0,
    categories: CATEGORIES,
    category: "",
    songs: [],
    deadline: ctx.now + VOTE_MS,
    votes: new Map(),
    picks: new Map(),
    totals: new Map(),
  }),
  onAction(s, playerId, raw, ctx) {
    const parsed = melodiaAction.safeParse(raw);
    if (!parsed.success) return false;
    const { type, round, choice } = parsed.data;
    if (round !== s.round || ctx.now > s.deadline) return false;
    if (type === "vote") {
      if (s.phase !== "vote" || s.votes.has(playerId) || choice >= s.categories.length) return false;
      s.votes.set(playerId, choice);
    } else {
      if (s.phase !== "question" || s.picks.has(playerId) || choice > 3) return false;
      const points = quizPoints(choice === song(s).correct, s.deadline - ctx.now, QUESTION_MS);
      s.picks.set(playerId, { choice, points });
    }
    closeIfEveryoneAnswered(s, ctx);
    return true;
  },
  onTimer(s, ctx) {
    if (s.phase === "vote") return closeVote(s, ctx);
    if (s.phase === "ready") return enter(s, "question", ctx);
    if (s.phase === "question") return reveal(s, ctx);
    if (s.phase !== "reveal") return;
    if (s.round + 1 >= SERIES * PER_SERIES) return enter(s, "done", ctx);
    s.round++;
    s.votes = new Map();
    s.picks = new Map();
    enter(s, s.round % PER_SERIES === 0 ? "vote" : "ready", ctx);
  },
  onPlayersChanged: closeIfEveryoneAnswered,
  timer: (s) => (s.phase === "done" ? null : { deadline: s.deadline, duration: DURATION[s.phase] }),
  isDone: (s) => s.phase === "done",
  scores: (s) => s.totals,
  screenView(s) {
    return {
      ...common(s),
      clip: s.phase === "vote" || s.phase === "done" ? null : song(s).url,
      votes: s.phase === "vote" ? tally(s) : [],
      answeredIds: s.phase === "vote" ? [...s.votes.keys()] : [...s.picks.keys()],
      picks: s.phase === "reveal" ? [...s.picks].map(([playerId, p]) => ({ playerId, ...p })) : [],
      scores: Object.fromEntries(s.totals),
    };
  },
  playerView(s, playerId) {
    const pick = s.picks.get(playerId);
    return {
      ...common(s),
      myChoice: (s.phase === "vote" ? s.votes.get(playerId) : pick?.choice) ?? null,
      myPoints: s.phase === "reveal" ? (pick?.points ?? 0) : null,
      myTotal: s.totals.get(playerId) ?? 0,
    };
  },
};
