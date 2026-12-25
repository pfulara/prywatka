import { dobranockaContent, type DobranockaCard } from "@imprezownia/content";
import { dobranockaAction } from "@imprezownia/shared";
import { pickUnused, shuffle } from "./pick";
import type { GameCtx, GameModule } from "./types";

export const HAND = 7;
export const MAX_ROUNDS = 10;
export const PICK_MS = 45_000;
export const JUDGE_MS = 90_000;
export const REVEAL_MS = 9_000;
/** Przy małym stole każda osoba sędziuje dwa razy. */
const SMALL_TABLE = 4;
const DURATION = { pick: PICK_MS, judge: JUDGE_MS, reveal: REVEAL_MS };

export interface DobranockaState {
  prompts: string[];
  /** Kto sędziuje w kolejnych rundach. */
  judges: string[];
  round: number;
  phase: "pick" | "judge" | "reveal" | "done";
  deadline: number;
  hands: Map<string, DobranockaCard[]>;
  played: Map<string, DobranockaCard>;
  options: { playerId: string; text: string }[];
  winner: { option: number; playerId: string } | null;
  totals: Map<string, number>;
}

const judgeOf = (s: DobranockaState) => s.judges[s.round]!;

function enter(s: DobranockaState, phase: "pick" | "judge" | "reveal", ctx: GameCtx) {
  s.phase = phase;
  s.deadline = ctx.now + DURATION[phase];
}

/** Dobiera obecnym karty do pełnej ręki; żadna karta nie trafia do dwóch osób naraz. */
function deal(s: DobranockaState, ctx: GameCtx) {
  for (const { id, connected } of ctx.players) {
    const hand = s.hands.get(id) ?? [];
    // Kto już zagrał, dobiera dopiero w następnej rundzie.
    if (!connected || s.played.has(id) || hand.length >= HAND) continue;
    const held = new Set([...s.hands.values()].flat().map((c) => c.id));
    const pool = dobranockaContent.cards.filter((c) => !held.has(c.id));
    s.hands.set(id, [...hand, ...pickUnused(pool, HAND - hand.length, ctx.used, ctx.random)]);
  }
}

function startRound(s: DobranockaState, from: number, ctx: GameCtx) {
  const next = s.judges.findIndex(
    (id, i) => i >= from && ctx.players.some((p) => p.id === id && p.connected),
  );
  if (next < 0) {
    s.phase = "done";
    return;
  }
  s.round = next;
  s.played = new Map();
  s.options = [];
  s.winner = null;
  deal(s, ctx);
  enter(s, "pick", ctx);
}

function startJudging(s: DobranockaState, ctx: GameCtx) {
  const cards = [...s.played].map(([playerId, c]) => ({ playerId, text: c.text }));
  s.options = shuffle(cards, ctx.random);
  enter(s, s.options.length ? "judge" : "reveal", ctx);
}

function judgeIfEveryonePlayed(s: DobranockaState, ctx: GameCtx) {
  const waiting = ctx.players.filter((p) => p.connected && p.id !== judgeOf(s));
  if (waiting.length && waiting.every((p) => s.played.has(p.id))) startJudging(s, ctx);
}

function common(s: DobranockaState) {
  return {
    game: "dobranocka" as const,
    phase: s.phase === "done" ? ("reveal" as const) : s.phase,
    round: s.round,
    rounds: s.judges.length,
    prompt: s.prompts[s.round]!,
    judgeId: judgeOf(s),
    options: s.options.map((o) => o.text),
    winner: s.winner,
  };
}

export const dobranocka: GameModule<DobranockaState> = {
  id: "dobranocka",
  init(ctx) {
    const ids = shuffle(ctx.players.filter((p) => p.connected).map((p) => p.id), ctx.random);
    const judges = (ids.length <= SMALL_TABLE ? [...ids, ...ids] : ids).slice(0, MAX_ROUNDS);
    const s: DobranockaState = {
      prompts: pickUnused(dobranockaContent.prompts, judges.length, ctx.used, ctx.random).map((p) => p.text),
      judges,
      round: 0,
      phase: "pick",
      deadline: 0,
      hands: new Map(),
      played: new Map(),
      options: [],
      winner: null,
      totals: new Map(),
    };
    startRound(s, 0, ctx);
    return s;
  },
  onAction(s, playerId, raw, ctx) {
    const parsed = dobranockaAction.safeParse(raw);
    if (!parsed.success) return false;
    const a = parsed.data;
    if (a.round !== s.round || ctx.now > s.deadline) return false;
    if (a.type === "play") {
      if (s.phase !== "pick" || playerId === judgeOf(s) || s.played.has(playerId)) return false;
      const hand = s.hands.get(playerId) ?? [];
      const card = hand.find((c) => c.id === a.cardId);
      if (!card) return false;
      s.played.set(playerId, card);
      s.hands.set(playerId, hand.filter((c) => c !== card));
      judgeIfEveryonePlayed(s, ctx);
      return true;
    }
    const option = s.options[a.option];
    if (s.phase !== "judge" || playerId !== judgeOf(s) || !option) return false;
    s.winner = { option: a.option, playerId: option.playerId };
    s.totals.set(option.playerId, (s.totals.get(option.playerId) ?? 0) + 1);
    enter(s, "reveal", ctx);
    return true;
  },
  onTimer(s, ctx) {
    if (s.phase === "pick") startJudging(s, ctx);
    else if (s.phase === "judge") enter(s, "reveal", ctx);
    else if (s.phase === "reveal") startRound(s, s.round + 1, ctx);
  },
  onPlayersChanged(s, ctx) {
    if (s.phase !== "pick" && s.phase !== "judge") return;
    // Zerwane połączenie sędziego może wrócić, ale usunięta osoba już nie wybierze.
    if (!ctx.players.some((p) => p.id === judgeOf(s))) return enter(s, "reveal", ctx);
    if (s.phase !== "pick") return;
    deal(s, ctx);
    judgeIfEveryonePlayed(s, ctx);
  },
  timer: (s) => (s.phase === "done" ? null : { deadline: s.deadline, duration: DURATION[s.phase] }),
  awaited(s, ctx) {
    const judge = judgeOf(s);
    if (s.phase === "judge") return { who: [judge], moved: [] };
    if (s.phase !== "pick") return null;
    return { who: ctx.players.map((p) => p.id).filter((id) => id !== judge), moved: [...s.played.keys()] };
  },
  isDone: (s) => s.phase === "done",
  scores: (s) => s.totals,
  screenView: (s) => ({
    ...common(s),
    answeredIds: s.phase === "pick" ? [...s.played.keys()] : [],
    scores: Object.fromEntries(s.totals),
  }),
  playerView: (s, playerId) => ({
    ...common(s),
    hand: s.hands.get(playerId) ?? [],
    myCard: s.played.get(playerId)?.text ?? null,
    myTotal: s.totals.get(playerId) ?? 0,
  }),
};
