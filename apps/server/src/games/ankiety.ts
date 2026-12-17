import { ankiety as pool, type Ankieta } from "@imprezownia/content";
import { ankietyAction, type Team } from "@imprezownia/shared";
import { findAnswer } from "./match";
import { pickUnused } from "./pick";
import { other, Squads } from "./squads";
import type { GameCtx, GameModule } from "./types";

export const ROUNDS = 5;
export const MAX_MISSES = 3;
/** Po tylu pojedynkach bez trafienia tablicę dostaje drużyna, która przegrywa. */
export const MAX_DUELS = 3;
export const DURATION = {
  buzz: 25_000,
  duel: 15_000,
  play: 25_000,
  steal: 30_000,
  reveal: 10_000,
};

type Phase = keyof typeof DURATION;
type Last = { playerId: string; text: string; result: "hit" | "miss" | "repeat" };

export interface AnkietyState {
  squads: Squads;
  questions: Ankieta[];
  round: number;
  phase: Phase | "done";
  step: number;
  deadline: number;
  found: Set<number>;
  duels: number;
  pair: [string | null, string | null];
  /** Wynik pierwszej odpowiedzi w pojedynku: numer trafienia, -1 za pudło; null przed nią. */
  first: number | null;
  activeId: string | null;
  activeTeam: Team;
  owner: Team | null;
  misses: number;
  last: Last | null;
  roundWinner: Team | null;
  points: [number, number];
}

const question = (s: AnkietyState) => s.questions[s.round]!;
const multiplier = (s: AnkietyState) => (s.round === s.questions.length - 1 ? 2 : 1);
const pot = (s: AnkietyState) =>
  [...s.found].reduce((sum, i) => sum + question(s).answers[i]!.points, 0) * multiplier(s);

function enter(s: AnkietyState, phase: Phase, ctx: GameCtx) {
  s.phase = phase;
  s.step++;
  s.deadline = ctx.now + DURATION[phase];
}

/** Oddaje głos drużynie; w pojedynku i przejęciu odpowiada konkretna osoba. */
function ask(s: AnkietyState, phase: "duel" | "play" | "steal", team: Team, id: string | null, ctx: GameCtx) {
  s.activeTeam = team;
  s.activeId = id;
  enter(s, phase, ctx);
}

function startDuel(s: AnkietyState, ctx: GameCtx) {
  s.pair = [s.squads.next(0), s.squads.next(1)];
  s.first = null;
  s.activeId = null;
  enter(s, "buzz", ctx);
}

function startRound(s: AnkietyState, round: number, ctx: GameCtx) {
  if (round >= s.questions.length) {
    s.phase = "done";
    return;
  }
  Object.assign(s, {
    round,
    found: new Set(),
    duels: 0,
    owner: null,
    misses: 0,
    last: null,
    roundWinner: null,
  });
  startDuel(s, ctx);
}

function finishRound(s: AnkietyState, winner: Team, ctx: GameCtx) {
  s.points[winner] += pot(s);
  s.roundWinner = winner;
  s.activeId = null;
  enter(s, "reveal", ctx);
}

function keepPlaying(s: AnkietyState, ctx: GameCtx) {
  const team = s.owner!;
  if (s.found.size === question(s).answers.length) finishRound(s, team, ctx);
  else if (s.misses >= MAX_MISSES) ask(s, "steal", other(team), s.squads.next(other(team)), ctx);
  else ask(s, "play", team, s.squads.next(team), ctx);
}

function takeBoard(s: AnkietyState, team: Team, ctx: GameCtx) {
  s.owner = team;
  keepPlaying(s, ctx);
}

function duelLost(s: AnkietyState, ctx: GameCtx) {
  s.duels++;
  if (s.duels < MAX_DUELS) startDuel(s, ctx);
  else takeBoard(s, s.points[1] < s.points[0] ? 1 : 0, ctx);
}

/** `hit` to numer nowo odkrytej odpowiedzi albo -1. */
function settle(s: AnkietyState, hit: number, ctx: GameCtx) {
  if (hit >= 0) s.found.add(hit);
  const team = s.activeTeam;
  if (s.phase === "play") {
    if (hit < 0) s.misses++;
    keepPlaying(s, ctx);
  } else if (s.phase === "steal") {
    finishRound(s, hit >= 0 ? team : other(team), ctx);
  } else if (s.phase === "duel") {
    if (hit === 0) return takeBoard(s, team, ctx);
    if (s.first === null) {
      s.first = hit;
      const rival = other(team);
      return ask(s, "duel", rival, s.pair[rival], ctx);
    }
    if (hit < 0 && s.first < 0) return duelLost(s, ctx);
    // Odpowiedzi są ułożone od najwyżej punktowanej, więc wygrywa mniejszy numer.
    const won = hit >= 0 && (s.first < 0 || hit < s.first);
    takeBoard(s, won ? team : other(team), ctx);
  }
}

function common(s: AnkietyState) {
  const open = s.phase === "reveal" || s.phase === "done";
  return {
    game: "ankiety" as const,
    phase: s.phase === "done" ? ("reveal" as const) : s.phase,
    round: s.round,
    rounds: s.questions.length,
    step: s.step,
    question: question(s).question,
    board: question(s).answers.map(({ text, points }, i) =>
      open || s.found.has(i) ? { text, points, found: s.found.has(i) } : null,
    ),
    pair: s.pair,
    activeId: s.activeId,
    owner: s.owner,
    misses: s.misses,
    pot: pot(s),
    multiplier: multiplier(s),
    last: s.last,
    roundWinner: s.roundWinner,
    teamScores: s.points,
  };
}

export const ankiety: GameModule<AnkietyState> = {
  id: "ankiety",
  init(ctx) {
    const s: AnkietyState = {
      squads: new Squads(ctx),
      questions: pickUnused(pool, ROUNDS, ctx.used, ctx.random),
      round: 0,
      phase: "buzz",
      step: 0,
      deadline: 0,
      found: new Set(),
      duels: 0,
      pair: [null, null],
      first: null,
      activeId: null,
      activeTeam: 0,
      owner: null,
      misses: 0,
      last: null,
      roundWinner: null,
      points: [0, 0],
    };
    startRound(s, 0, ctx);
    return s;
  },
  onAction(s, playerId, raw, ctx) {
    const parsed = ankietyAction.safeParse(raw);
    if (!parsed.success) return false;
    const a = parsed.data;
    if (a.step !== s.step || ctx.now > s.deadline) return false;
    if (a.type === "buzz") {
      const team = s.pair.indexOf(playerId);
      if (s.phase !== "buzz" || (team !== 0 && team !== 1)) return false;
      s.last = null;
      ask(s, "duel", team, playerId, ctx);
      return true;
    }
    if (playerId !== s.activeId) return false;
    const hit = findAnswer(a.text, question(s).answers);
    if (s.found.has(hit)) {
      // Powtórka nie jest pudłem: czas leci dalej, można wpisać coś innego.
      s.last = { playerId, text: a.text, result: "repeat" };
      return true;
    }
    s.last = { playerId, text: a.text, result: hit >= 0 ? "hit" : "miss" };
    settle(s, hit, ctx);
    return true;
  },
  onTimer(s, ctx) {
    if (s.phase === "buzz") return duelLost(s, ctx);
    if (s.phase === "reveal") return startRound(s, s.round + 1, ctx);
    if (s.phase === "done") return;
    s.last = s.activeId ? { playerId: s.activeId, text: "", result: "miss" } : null;
    settle(s, -1, ctx);
  },
  onPlayersChanged(s, ctx) {
    s.squads.update(ctx);
    if (s.phase === "buzz") {
      for (const team of [0, 1] as const)
        if (!s.squads.isHere(s.pair[team])) s.pair[team] = s.squads.next(team);
    } else if ((s.phase === "duel" || s.phase === "play" || s.phase === "steal") && !s.squads.isHere(s.activeId)) {
      // Zastępstwo z tej samej drużyny, bez straty szansy.
      const id = s.squads.next(s.activeTeam);
      if (!id) return;
      if (s.phase === "duel") s.pair[s.activeTeam] = id;
      ask(s, s.phase, s.activeTeam, id, ctx);
    }
  },
  timer: (s) => (s.phase === "done" ? null : { deadline: s.deadline, duration: DURATION[s.phase] }),
  isDone: (s) => s.phase === "done",
  scores: (s) => s.squads.scores(s.points),
  screenView: (s) => ({
    ...common(s),
    answeredIds: [],
    scores: Object.fromEntries(s.squads.scores(s.points)),
  }),
  playerView: common,
};
