import { tabuCards } from "@imprezownia/content";
import { normalizeAnswer, slowozaslowoAction, type Clue, type Team } from "@imprezownia/shared";
import { pickUnused } from "./pick";
import { Squads } from "./squads";
import type { GameCtx, GameModule } from "./types";

export const ROUNDS = 6;
/** Po tylu turach bez trafienia hasło odkrywa się samo. */
export const MAX_TURNS = 10;
export const DURATION = { ready: 20_000, play: 90_000, reveal: 8_000 };

type Phase = keyof typeof DURATION;

export const singleWords = tabuCards.filter((c) => !/\s/.test(c.word));

export interface SlowozaslowoState {
  squads: Squads;
  words: string[];
  round: number;
  /** Numer tury w obrębie hasła. */
  turn: number;
  step: number;
  phase: Phase | "done";
  deadline: number;
  pair: [string | null, string | null];
  clues: (Clue & { turn: number })[];
  winner: Team | null;
  points: [number, number];
}

const word = (s: SlowozaslowoState) => s.words[s.round]!;
/** Drużyny na zmianę zaczynają kolejne hasła. */
const teamOnTurn = (s: SlowozaslowoState): Team => ((s.round + s.turn) % 2 === 0 ? 0 : 1);

function enter(s: SlowozaslowoState, phase: Phase, ctx: GameCtx) {
  s.phase = phase;
  s.step++;
  s.deadline = ctx.now + DURATION[phase];
}

function startRound(s: SlowozaslowoState, round: number, ctx: GameCtx) {
  if (round >= s.words.length) {
    s.phase = "done";
    return;
  }
  s.round = round;
  s.turn = 0;
  s.clues = [];
  s.winner = null;
  s.pair = [s.squads.next(0), s.squads.next(1)];
  enter(s, "ready", ctx);
}

function endTurn(s: SlowozaslowoState, ctx: GameCtx) {
  if (s.turn + 1 >= MAX_TURNS) return enter(s, "reveal", ctx);
  s.turn++;
  enter(s, "play", ctx);
}

function common(s: SlowozaslowoState) {
  return {
    game: "slowozaslowo" as const,
    phase: s.phase === "done" ? ("reveal" as const) : s.phase,
    round: s.round,
    rounds: s.words.length,
    step: s.step,
    team: teamOnTurn(s),
    pair: s.pair,
    clues: s.clues.map(({ team, text }) => ({ team, text })),
    winner: s.winner,
    teamScores: s.points,
  };
}
const revealed = (s: SlowozaslowoState) => s.phase === "reveal" || s.phase === "done";

export const slowozaslowo: GameModule<SlowozaslowoState> = {
  id: "slowozaslowo",
  init(ctx) {
    const s: SlowozaslowoState = {
      squads: new Squads(ctx),
      words: pickUnused(singleWords, ROUNDS, ctx.used, ctx.random).map((c) => c.word),
      round: 0,
      turn: 0,
      step: 0,
      phase: "ready",
      deadline: 0,
      pair: [null, null],
      clues: [],
      winner: null,
      points: [0, 0],
    };
    startRound(s, 0, ctx);
    return s;
  },
  onAction(s, playerId, raw, ctx) {
    const parsed = slowozaslowoAction.safeParse(raw);
    if (!parsed.success) return false;
    const a = parsed.data;
    if (a.step !== s.step || ctx.now > s.deadline) return false;
    const team = teamOnTurn(s);
    if (a.type === "start") {
      if (s.phase !== "ready" || playerId !== s.pair[team]) return false;
      enter(s, "play", ctx);
      return true;
    }
    if (s.phase !== "play") return false;
    if (a.type === "clue") {
      const key = normalizeAnswer(a.text);
      if (playerId !== s.pair[team] || !key || key === normalizeAnswer(word(s))) return false;
      const mine = s.clues.find((c) => c.turn === s.turn);
      if (mine) mine.text = a.text;
      else s.clues.push({ team, text: a.text, turn: s.turn });
      return true;
    }
    if (playerId !== ctx.hostId) return false;
    if (a.type === "endTurn") endTurn(s, ctx);
    else {
      if (a.type === "award") {
        s.winner = team;
        s.points[team]++;
      }
      enter(s, "reveal", ctx);
    }
    return true;
  },
  onTimer(s, ctx) {
    if (s.phase === "ready") enter(s, "play", ctx);
    else if (s.phase === "play") endTurn(s, ctx);
    else if (s.phase === "reveal") startRound(s, s.round + 1, ctx);
  },
  onPlayersChanged(s, ctx) {
    s.squads.update(ctx);
    if (s.phase !== "ready" && s.phase !== "play") return;
    for (const team of [0, 1] as const) {
      const id = s.pair[team];
      // W trakcie tury zerwane połączenie może wrócić, więc zastępujemy tylko usuniętych.
      const gone = s.phase === "ready" ? !s.squads.isHere(id) : id === null || s.squads.teamOf(id) === undefined;
      if (gone) s.pair[team] = s.squads.next(team);
    }
  },
  timer: (s) => (s.phase === "done" ? null : { deadline: s.deadline, duration: DURATION[s.phase] }),
  isDone: (s) => s.phase === "done",
  scores: (s) => s.squads.scores(s.points),
  screenView: (s) => ({
    ...common(s),
    word: revealed(s) ? word(s) : null,
    answeredIds: [],
    scores: Object.fromEntries(s.squads.scores(s.points)),
  }),
  playerView: (s, playerId) => ({
    ...common(s),
    word: revealed(s) || s.pair.includes(playerId) ? word(s) : null,
    myClue:
      playerId === s.pair[teamOnTurn(s)] ? (s.clues.find((c) => c.turn === s.turn)?.text ?? null) : null,
  }),
};
