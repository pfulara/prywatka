import { literaPhrases, type LiteraPhrase } from "@imprezownia/content";
import { HIDDEN, LETTERS, literaAction, type LiteraMove } from "@imprezownia/shared";
import { answerKey, closeEnough } from "./match";
import { pickUnused, shuffle } from "./pick";
import type { GameCtx, GameModule } from "./types";

export const ROUNDS = 5;
export const TURN_MS = 30_000;
export const REVEAL_MS = 8_000;
const MAX_POOL = 1000;
/** Po tylu pełnych kolejkach bez żadnego ruchu hasło odkrywa się samo. */
const IDLE_LAPS = 2;

export interface LiteraState {
  phrases: LiteraPhrase[];
  round: number;
  step: number;
  phase: "guess" | "reveal" | "done";
  deadline: number;
  /** Na początku osoba, której trwa tura. */
  queue: string[];
  used: Set<string>;
  out: Set<string>;
  /** Tury z rzędu bez ruchu. */
  idle: number;
  last: LiteraMove | null;
  winnerId: string | null;
  totals: Map<string, number>;
}

const phrase = (s: LiteraState) => s.phrases[s.round]!.text.toLocaleUpperCase("pl");
const isLetter = (c: string) => LETTERS.includes(c);

/** Im więcej zakrytych pól, tym więcej punktów. Pudła puli nie zmieniają. */
export function pool(s: LiteraState): number {
  const letters = [...phrase(s)].filter(isLetter);
  const hidden = letters.filter((c) => !s.used.has(c)).length;
  return Math.round((MAX_POOL * hidden) / letters.length / 10) * 10;
}

function reveal(s: LiteraState, ctx: GameCtx) {
  s.phase = "reveal";
  s.step++;
  s.deadline = ctx.now + REVEAL_MS;
}

/** Oddaje turę pierwszej obecnej osobie z kolejki, która jeszcze nie odpadła. */
function giveTurn(s: LiteraState, ctx: GameCtx) {
  const here = new Set(ctx.players.filter((p) => p.connected).map((p) => p.id));
  const playing = s.queue.filter((id) => here.has(id) && !s.out.has(id));
  if (!playing.length || s.idle >= playing.length * IDLE_LAPS) return reveal(s, ctx);
  s.queue.push(...s.queue.splice(0, s.queue.indexOf(playing[0]!)));
  s.step++;
  s.deadline = ctx.now + TURN_MS;
}

function pass(s: LiteraState, ctx: GameCtx) {
  s.queue.push(...s.queue.splice(0, 1));
  giveTurn(s, ctx);
}

function startRound(s: LiteraState, round: number, ctx: GameCtx) {
  if (round >= s.phrases.length) {
    s.phase = "done";
    return;
  }
  Object.assign(s, { round, phase: "guess", used: new Set(), out: new Set(), idle: 0, last: null, winnerId: null });
  giveTurn(s, ctx);
}

function common(s: LiteraState) {
  const open = s.phase !== "guess";
  const text = phrase(s);
  return {
    game: "litera" as const,
    phase: open ? ("reveal" as const) : ("guess" as const),
    round: s.round,
    rounds: s.phrases.length,
    step: s.step,
    category: s.phrases[s.round]!.category,
    cells: [...text].map((c) => (open || !isLetter(c) || s.used.has(c) ? c : HIDDEN)).join(""),
    misses: [...s.used].filter((c) => !text.includes(c)),
    pool: pool(s),
    activeId: open ? null : (s.queue[0] ?? null),
    outIds: [...s.out],
    last: s.last,
    winnerId: s.winnerId,
  };
}

export const litera: GameModule<LiteraState> = {
  id: "litera",
  init(ctx) {
    const s: LiteraState = {
      phrases: pickUnused(literaPhrases, ROUNDS, ctx.used, ctx.random),
      round: 0,
      step: 0,
      phase: "guess",
      deadline: 0,
      queue: shuffle(ctx.players.map((p) => p.id), ctx.random),
      used: new Set(),
      out: new Set(),
      idle: 0,
      last: null,
      winnerId: null,
      totals: new Map(),
    };
    startRound(s, 0, ctx);
    return s;
  },
  onAction(s, playerId, raw, ctx) {
    const parsed = literaAction.safeParse(raw);
    if (!parsed.success || s.phase !== "guess") return false;
    const a = parsed.data;
    if (a.step !== s.step || playerId !== s.queue[0] || ctx.now > s.deadline) return false;
    const text = phrase(s);
    if (a.type === "letter") {
      if (s.used.has(a.letter)) return false;
      s.used.add(a.letter);
      s.last = { playerId, kind: text.includes(a.letter) ? "hit" : "miss", text: a.letter };
      s.idle = 0;
      // Ostatnia litera odkrywa hasło, więc nie ma już czego zgadywać.
      if (pool(s) === 0) reveal(s, ctx);
      else pass(s, ctx);
      return true;
    }
    s.idle = 0;
    if (closeEnough(answerKey(a.text), answerKey(text))) {
      s.last = null;
      s.winnerId = playerId;
      s.totals.set(playerId, (s.totals.get(playerId) ?? 0) + pool(s));
      s.queue.push(...s.queue.splice(0, 1));
      reveal(s, ctx);
    } else {
      s.last = { playerId, kind: "wrong", text: a.text };
      s.out.add(playerId);
      pass(s, ctx);
    }
    return true;
  },
  onTimer(s, ctx) {
    if (s.phase === "reveal") return startRound(s, s.round + 1, ctx);
    if (s.phase !== "guess") return;
    s.last = { playerId: s.queue[0]!, kind: "timeout", text: "" };
    s.idle++;
    pass(s, ctx);
  },
  onPlayersChanged(s, ctx) {
    const ids = ctx.players.map((p) => p.id);
    const active = s.queue[0];
    s.queue = s.queue.filter((id) => ids.includes(id));
    s.queue.push(...ids.filter((id) => !s.queue.includes(id)));
    // Zerwane połączenie może wrócić przed końcem tury, ale usunięta osoba już nie.
    if (s.phase === "guess" && s.queue[0] !== active) giveTurn(s, ctx);
  },
  timer: (s) =>
    s.phase === "done" ? null : { deadline: s.deadline, duration: s.phase === "guess" ? TURN_MS : REVEAL_MS },
  awaited: (s) => (s.phase === "guess" ? { who: s.queue.slice(0, 1), moved: [] } : null),
  isDone: (s) => s.phase === "done",
  scores: (s) => s.totals,
  screenView: (s) => ({ ...common(s), answeredIds: [], scores: Object.fromEntries(s.totals) }),
  playerView: (s, playerId) => ({ ...common(s), myTotal: s.totals.get(playerId) ?? 0 }),
};
