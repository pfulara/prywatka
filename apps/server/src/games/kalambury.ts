import { kalamburyWords, type KalamburyWord } from "@imprezownia/content";
import { kalamburyAction, MAX_COORDS, type Stroke } from "@imprezownia/shared";
import { solves } from "./match";
import { pickUnused, shuffle } from "./pick";
import type { GameCtx, GameModule } from "./types";

export const DRAW_MS = 90_000;
export const REVEAL_MS = 7_000;
/** Przy małym stole każda osoba rysuje dwa razy. */
const SMALL_TABLE = 4;
/** Tyle ostatnich strzałów mieści się obok rysunku. */
const SHOWN_GUESSES = 4;

export interface KalamburyState {
  words: KalamburyWord[];
  /** Kto rysuje w kolejnych rundach. */
  order: string[];
  round: number;
  phase: "draw" | "reveal" | "done";
  deadline: number;
  strokes: Stroke[];
  guesserId: string | null;
  misses: { playerId: string; text: string }[];
  totals: Map<string, number>;
}

const isPresent = (id: string, ctx: GameCtx) => ctx.players.some((p) => p.id === id && p.connected);

/** Zaczyna najbliższą rundę, której rysownik siedzi przy stole. */
function startRound(s: KalamburyState, from: number, ctx: GameCtx) {
  const next = s.order.findIndex((id, i) => i >= from && isPresent(id, ctx));
  if (next < 0) {
    s.phase = "done";
    return;
  }
  s.round = next;
  s.phase = "draw";
  s.deadline = ctx.now + DRAW_MS;
  s.strokes = [];
  s.guesserId = null;
  s.misses = [];
}

function reveal(s: KalamburyState, guesserId: string | null, ctx: GameCtx) {
  s.guesserId = guesserId;
  if (guesserId) s.totals.set(guesserId, (s.totals.get(guesserId) ?? 0) + 1);
  s.phase = "reveal";
  s.deadline = ctx.now + REVEAL_MS;
}

function common(s: KalamburyState) {
  return {
    game: "kalambury" as const,
    phase: s.phase === "draw" ? ("draw" as const) : ("reveal" as const),
    round: s.round,
    rounds: s.order.length,
    drawerId: s.order[s.round]!,
    word: s.phase === "draw" ? null : s.words[s.round]!.word,
    guesserId: s.guesserId,
    guesses: s.misses.map((m, id) => ({ id, ...m })).slice(-SHOWN_GUESSES),
  };
}

export const kalambury: GameModule<KalamburyState> = {
  id: "kalambury",
  init(ctx) {
    const ids = shuffle(ctx.players.filter((p) => p.connected).map((p) => p.id), ctx.random);
    const order = ids.length <= SMALL_TABLE ? [...ids, ...ids] : ids;
    const s: KalamburyState = {
      words: pickUnused(kalamburyWords, order.length, ctx.used, ctx.random),
      order,
      round: 0,
      phase: "draw",
      deadline: 0,
      strokes: [],
      guesserId: null,
      misses: [],
      totals: new Map(),
    };
    startRound(s, 0, ctx);
    return s;
  },
  onAction(s, playerId, raw, ctx) {
    const parsed = kalamburyAction.safeParse(raw);
    if (!parsed.success || s.phase !== "draw") return false;
    const a = parsed.data;
    if (a.round !== s.round) return false;
    const draws = playerId === s.order[s.round];
    if (a.type === "guess") {
      if (draws || ctx.now > s.deadline) return false;
      const { word, aliases } = s.words[s.round]!;
      if (solves(a.text, { answer: word, aliases })) reveal(s, playerId, ctx);
      else s.misses.push({ playerId, text: a.text });
      return true;
    }
    if (!draws) return false;
    if (a.type === "trim") {
      s.strokes.splice(a.strokes);
      return "screen";
    }
    const before = s.strokes[a.stroke]?.points ?? [];
    if (a.stroke > s.strokes.length || a.from > before.length) return false;
    const total = s.strokes.reduce((n, x) => n + x.points.length, 0) - before.length;
    if (total + a.from + a.points.length > MAX_COORDS) return false;
    s.strokes[a.stroke] = { pen: a.pen, points: [...before.slice(0, a.from), ...a.points] };
    return "screen";
  },
  onTimer(s, ctx) {
    if (s.phase === "draw") reveal(s, null, ctx);
    else if (s.phase === "reveal") startRound(s, s.round + 1, ctx);
  },
  onPlayersChanged(s, ctx) {
    // Po zerwaniu połączenia czekamy do końca czasu, ale usunięta osoba już nie wróci.
    if (s.phase === "draw" && !ctx.players.some((p) => p.id === s.order[s.round]))
      reveal(s, null, ctx);
  },
  timer: (s) =>
    s.phase === "done"
      ? null
      : { deadline: s.deadline, duration: s.phase === "draw" ? DRAW_MS : REVEAL_MS },
  awaited(s, ctx) {
    // Po pierwszym strzale stół już żyje i nie ma kogo poganiać.
    if (s.phase !== "draw" || s.misses.length) return null;
    const drawer = s.order[s.round]!;
    if (!s.strokes.length) return { who: [drawer], moved: [] };
    return { who: ctx.players.map((p) => p.id).filter((id) => id !== drawer), moved: [] };
  },
  isDone: (s) => s.phase === "done",
  scores: (s) => s.totals,
  screenView: (s) => ({
    ...common(s),
    strokes: s.strokes,
    answeredIds: [],
    scores: Object.fromEntries(s.totals),
  }),
  playerView(s, playerId) {
    const c = common(s);
    const draws = s.phase === "draw" && playerId === c.drawerId;
    return {
      ...c,
      word: draws ? s.words[s.round]!.word : c.word,
      strokes: draws ? s.strokes : null,
      miss: s.misses.findLast((m) => m.playerId === playerId)?.text ?? null,
      myTotal: s.totals.get(playerId) ?? 0,
    };
  },
};
