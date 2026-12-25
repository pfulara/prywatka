import { sciemaPrompts, type SciemaPrompt } from "@imprezownia/content";
import { sciemaAction } from "@imprezownia/shared";
import { answerKey as key, closeEnough } from "./match";
import { pickUnused, shuffle } from "./pick";
import type { GameCtx, GameModule } from "./types";

export const ROUNDS = 5;
export const WRITE_MS = 30_000;
export const VOTE_MS = 35_000;
export const REVEAL_MS = 14_000;
export const TRUTH_POINTS = 1000;
export const FOOL_POINTS = 500;
const MIN_OPTIONS = 4;

interface Option {
  text: string;
  truth: boolean;
  /** Identyczne ściemy łączą się w jedną i mają kilku autorów. */
  authors: string[];
}
export interface SciemaState {
  prompts: SciemaPrompt[];
  round: number;
  phase: "write" | "vote" | "reveal" | "done";
  deadline: number;
  lies: Map<string, string>;
  hitTruth: Set<string>;
  options: Option[];
  votes: Map<string, number>;
  gains: Map<string, number>;
  totals: Map<string, number>;
}

const DURATION = { write: WRITE_MS, vote: VOTE_MS, reveal: REVEAL_MS };

/** Jednakowa wielka litera, żeby zapis nie zdradzał prawdy. */
const display = (text: string) => text.charAt(0).toLocaleUpperCase("pl") + text.slice(1);

/** Prawda z literówką też jest prawdą, ale w krótkich słowach litera zmienia sens. */
export function isTruth(text: string, prompt: SciemaPrompt): boolean {
  const said = key(text);
  return [prompt.answer, ...prompt.aliases].map(key).some((t) => closeEnough(said, t));
}

function enter(s: SciemaState, phase: "write" | "vote" | "reveal", ctx: GameCtx) {
  s.phase = phase;
  s.deadline = ctx.now + DURATION[phase];
}

function startVote(s: SciemaState, ctx: GameCtx) {
  const prompt = s.prompts[s.round]!;
  const lies = new Map<string, Option>();
  for (const [id, text] of s.lies) {
    const same = lies.get(key(text));
    if (same) same.authors.push(id);
    else lies.set(key(text), { text: display(text), truth: false, authors: [id] });
  }
  for (const text of shuffle(prompt.decoys, ctx.random)) {
    if (lies.size + 1 >= MIN_OPTIONS) break;
    if (!lies.has(key(text)))
      lies.set(key(text), { text: display(text), truth: false, authors: [] });
  }
  const truth = { text: display(prompt.answer), truth: true, authors: [] };
  s.options = shuffle([truth, ...lies.values()], ctx.random);
  enter(s, "vote", ctx);
}

function reveal(s: SciemaState, ctx: GameCtx) {
  const gain = (id: string, n: number) => {
    s.gains.set(id, (s.gains.get(id) ?? 0) + n);
    s.totals.set(id, (s.totals.get(id) ?? 0) + n);
  };
  for (const [voter, i] of s.votes) {
    const option = s.options[i]!;
    if (option.truth) gain(voter, TRUTH_POINTS);
    for (const author of option.authors) gain(author, FOOL_POINTS);
  }
  enter(s, "reveal", ctx);
}

function advanceIfEveryoneDone(s: SciemaState, ctx: GameCtx) {
  if (s.phase !== "write" && s.phase !== "vote") return;
  const done = s.phase === "write" ? s.lies : s.votes;
  const present = ctx.players.filter((p) => p.connected);
  if (!present.length || !present.every((p) => done.has(p.id))) return;
  if (s.phase === "write") startVote(s, ctx);
  else reveal(s, ctx);
}

const votersOf = (s: SciemaState, option: number) =>
  [...s.votes].filter(([, v]) => v === option).map(([id]) => id);

function common(s: SciemaState) {
  return {
    game: "sciema" as const,
    phase: s.phase === "done" ? ("reveal" as const) : s.phase,
    round: s.round,
    rounds: s.prompts.length,
    prompt: s.prompts[s.round]!.prompt,
    options: s.options.map((o) => o.text),
    truth: s.phase === "reveal" ? s.prompts[s.round]!.answer : null,
  };
}

export const sciema: GameModule<SciemaState> = {
  id: "sciema",
  init: (ctx) => ({
    prompts: pickUnused(sciemaPrompts, ROUNDS, ctx.used, ctx.random),
    round: 0,
    phase: "write",
    deadline: ctx.now + WRITE_MS,
    lies: new Map(),
    hitTruth: new Set(),
    options: [],
    votes: new Map(),
    gains: new Map(),
    totals: new Map(),
  }),
  onAction(s, playerId, raw, ctx) {
    const parsed = sciemaAction.safeParse(raw);
    if (!parsed.success) return false;
    const a = parsed.data;
    if (a.round !== s.round || ctx.now > s.deadline) return false;
    if (a.type === "lie") {
      if (s.phase !== "write" || s.lies.has(playerId)) return false;
      if (isTruth(a.text, s.prompts[s.round]!)) {
        s.hitTruth.add(playerId);
        return true;
      }
      s.hitTruth.delete(playerId);
      s.lies.set(playerId, a.text);
    } else {
      const option = s.options[a.option];
      if (s.phase !== "vote" || s.votes.has(playerId) || !option) return false;
      if (option.authors.includes(playerId)) return false;
      s.votes.set(playerId, a.option);
    }
    advanceIfEveryoneDone(s, ctx);
    return true;
  },
  onTimer(s, ctx) {
    if (s.phase === "write") return startVote(s, ctx);
    if (s.phase === "vote") return reveal(s, ctx);
    if (s.phase !== "reveal") return;
    if (s.round + 1 >= s.prompts.length) {
      s.phase = "done";
      return;
    }
    s.round++;
    s.lies = new Map();
    s.hitTruth = new Set();
    s.options = [];
    s.votes = new Map();
    s.gains = new Map();
    enter(s, "write", ctx);
  },
  onPlayersChanged: advanceIfEveryoneDone,
  timer: (s) => (s.phase === "done" ? null : { deadline: s.deadline, duration: DURATION[s.phase] }),
  awaited(s, ctx) {
    const who = ctx.players.map((p) => p.id);
    // Kto wpisał prawdę, musi wymyślić coś innego, ale na pewno nie śpi.
    if (s.phase === "write") return { who, moved: [...s.lies.keys(), ...s.hitTruth] };
    return s.phase === "vote" ? { who, moved: [...s.votes.keys()] } : null;
  },
  isDone: (s) => s.phase === "done",
  scores: (s) => s.totals,
  screenView(s) {
    return {
      ...common(s),
      answeredIds: [...(s.phase === "write" ? s.lies : s.votes).keys()],
      reveal:
        s.phase === "reveal"
          ? s.options.map((o, i) => ({
              text: o.text,
              truth: o.truth,
              authorIds: o.authors,
              voterIds: votersOf(s, i),
            }))
          : [],
      scores: Object.fromEntries(s.totals),
    };
  },
  playerView(s, playerId) {
    const mine = s.options.findIndex((o) => o.authors.includes(playerId));
    const vote = s.votes.get(playerId);
    const picked = vote === undefined ? undefined : s.options[vote];
    return {
      ...common(s),
      myLie: s.lies.get(playerId) ?? null,
      hitTruth: s.hitTruth.has(playerId),
      myOption: mine < 0 ? null : mine,
      myVote: vote ?? null,
      result:
        s.phase === "reveal"
          ? {
              points: s.gains.get(playerId) ?? 0,
              foundTruth: !!picked?.truth,
              fooled: mine < 0 ? 0 : votersOf(s, mine).length,
              fooledBy: picked?.authors ?? [],
            }
          : null,
      myTotal: s.totals.get(playerId) ?? 0,
    };
  },
};
