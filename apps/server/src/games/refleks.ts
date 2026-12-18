import {
  AVATARS,
  REFLEKS,
  REFLEKS_IDS,
  REFLEKS_ROUNDS,
  refleksAction,
  STARS,
  TARGET_MS,
  type RefleksBoard,
  type RefleksId,
  type RefleksRow,
} from "@imprezownia/shared";
import { pickUnused, shuffle } from "./pick";
import type { GameCtx, GameModule } from "./types";

export const READY_MS = 5_000;
export const REVEAL_MS = 7_000;
const CROWD = 12;

export interface RefleksState {
  events: RefleksId[];
  round: number;
  phase: "ready" | "play" | "reveal" | "done";
  deadline: number;
  board: RefleksBoard;
  results: Map<string, number | null>;
  rows: RefleksRow[];
  totals: Map<string, number>;
}

const MORE_IS_BETTER = new Set<RefleksId>(["mlocka", "kolor", "strzalki", "rachunek", "gwiazdki"]);

/** Mniej znaczy lepiej; falstart jest zawsze ostatni. */
function cost(event: RefleksId, value: number | null): number {
  if (value === null) return Infinity;
  if (event === "piec") return Math.abs(value - TARGET_MS);
  return MORE_IS_BETTER.has(event) ? -value : value;
}

/** Konkurencje, których pokój jeszcze nie grał, a gdy się skończą, pula od nowa. */
function drawEvents(ctx: GameCtx): RefleksId[] {
  const pool = REFLEKS_IDS.map((id) => ({ id: `refleks:${id}`, event: id }));
  return pickUnused(pool, REFLEKS_ROUNDS, ctx.used, ctx.random).map((x) => x.event);
}

function makeSum(random: () => number): RefleksBoard["sums"][number] {
  const between = (lo: number, hi: number) => lo + Math.floor(random() * (hi - lo + 1));
  const kind = Math.floor(random() * 3);
  const [a, b, sign] =
    kind === 0
      ? [between(3, 49), between(2, 49), "+"]
      : kind === 1
        ? [between(20, 99), between(2, 19), "−"]
        : [between(2, 9), between(2, 9), "×"];
  const result = sign === "+" ? a + b : sign === "−" ? a - b : a * b;
  const options = new Set([result]);
  for (const d of shuffle([1, -1, 2, -2, 10, -10, sign === "×" ? a : 3], random)) {
    if (options.size === 4) break;
    if (result + d >= 0) options.add(result + d);
  }
  const list = shuffle([...options], random);
  return { text: `${a} ${sign} ${b}`, options: list, answer: list.indexOf(result) };
}

/** Od 1000 za pierwsze miejsce do 0 za ostatnie. `table` to liczba osób, które mogły zagrać. */
export function rankResults(event: RefleksId, results: Map<string, number | null>, table: number): RefleksRow[] {
  const rows = [...results].map(([playerId, value]) => ({ playerId, value, cost: cost(event, value) }));
  rows.sort((a, b) => (a.cost === b.cost ? 0 : a.cost - b.cost));
  const last = Math.max(table, rows.length) - 1;
  return rows.map(({ playerId, value, cost }) => {
    const place = rows.filter((r) => r.cost < cost).length;
    const points = value === null ? 0 : last > 0 ? Math.round(1000 * (1 - place / last)) : 1000;
    return { playerId, value, points };
  });
}

/** Pierwszy obrazek to zawsze gwiazdka, a bomby nie idą więcej niż dwie pod rząd. */
function makeStars(random: () => number): boolean[] {
  const stars: boolean[] = [];
  for (let i = 0; i < STARS; i++) stars.push(i === 0 || (!stars[i - 1] && !stars[i - 2]) || random() < 0.6);
  return stars;
}

function makeBoard(random: () => number): RefleksBoard {
  const below = (n: number) => Math.floor(random() * n);
  /** Inny numer niż `not`. */
  const other = (n: number, not: number) => (not + 1 + below(n - 1)) % n;
  const words: RefleksBoard["words"] = [];
  for (let i = 0; i < 80; i++) {
    const ink = i ? other(4, words[i - 1]!.ink) : below(4);
    // Co czwarte słowo zgadza się z kolorem, żeby nie dało się grać na pamięć.
    words.push({ ink, word: random() < 0.25 ? ink : other(4, ink) });
  }
  return {
    delay: 2000 + below(3500),
    order: shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], random),
    words,
    crowds: Array.from({ length: 5 }, () => {
      const base = below(AVATARS.length);
      return { base, odd: other(AVATARS.length, base), at: below(CROWD) };
    }),
    arrows: Array.from({ length: 80 }, () => ({ dir: below(4), flip: random() < 0.3 })),
    sums: Array.from({ length: 60 }, () => makeSum(random)),
    stars: makeStars(random),
  };
}

function reveal(s: RefleksState, ctx: GameCtx) {
  const table = new Set([...s.results.keys(), ...ctx.players.filter((p) => p.connected).map((p) => p.id)]).size;
  s.rows = rankResults(s.events[s.round]!, s.results, table);
  for (const r of s.rows) s.totals.set(r.playerId, (s.totals.get(r.playerId) ?? 0) + r.points);
  s.phase = "reveal";
  s.deadline = ctx.now + REVEAL_MS;
}

function revealIfEveryoneDone(s: RefleksState, ctx: GameCtx) {
  const present = ctx.players.filter((p) => p.connected);
  if (s.phase === "play" && present.length > 0 && present.every((p) => s.results.has(p.id))) reveal(s, ctx);
}

const common = (s: RefleksState) => ({
  game: "refleks" as const,
  phase: s.phase === "done" ? ("reveal" as const) : s.phase,
  round: s.round,
  rounds: s.events.length,
  event: s.events[s.round]!,
});

export const refleks: GameModule<RefleksState> = {
  id: "refleks",
  init: (ctx) => ({
    events: drawEvents(ctx),
    round: 0,
    phase: "ready",
    deadline: ctx.now + READY_MS,
    board: makeBoard(ctx.random),
    results: new Map(),
    rows: [],
    totals: new Map(),
  }),
  onAction(s, playerId, raw, ctx) {
    const parsed = refleksAction.safeParse(raw);
    if (!parsed.success || s.phase !== "play") return false;
    const { round, value } = parsed.data;
    const [min, max] = REFLEKS[s.events[s.round]!].range;
    if (round !== s.round || s.results.has(playerId) || (value !== null && (value < min || value > max))) return false;
    s.results.set(playerId, value);
    revealIfEveryoneDone(s, ctx);
    return true;
  },
  onTimer(s, ctx) {
    if (s.phase === "ready") {
      s.phase = "play";
      s.deadline = ctx.now + REFLEKS[s.events[s.round]!].limit;
      return;
    }
    if (s.phase === "play") return reveal(s, ctx);
    if (s.phase !== "reveal") return;
    if (s.round + 1 >= s.events.length) {
      s.phase = "done";
      return;
    }
    s.round++;
    s.phase = "ready";
    s.deadline = ctx.now + READY_MS;
    s.board = makeBoard(ctx.random);
    s.results = new Map();
    s.rows = [];
  },
  onPlayersChanged: revealIfEveryoneDone,
  timer(s) {
    if (s.phase === "done") return null;
    const duration = s.phase === "ready" ? READY_MS : s.phase === "play" ? REFLEKS[s.events[s.round]!].limit : REVEAL_MS;
    return { deadline: s.deadline, duration };
  },
  isDone: (s) => s.phase === "done",
  scores: (s) => s.totals,
  screenView: (s) => ({
    ...common(s),
    answeredIds: [...s.results.keys()],
    rows: s.rows,
    scores: Object.fromEntries(s.totals),
  }),
  playerView(s, playerId) {
    const row = s.rows.find((r) => r.playerId === playerId);
    return {
      ...common(s),
      board: s.phase === "play" ? s.board : null,
      done: s.results.has(playerId),
      myValue: s.results.get(playerId) ?? null,
      myPlace: row ? 1 + s.rows.filter((r) => r.points > row.points).length : null,
      myPoints: s.phase === "reveal" ? (row?.points ?? 0) : null,
      myTotal: s.totals.get(playerId) ?? 0,
    };
  },
};
