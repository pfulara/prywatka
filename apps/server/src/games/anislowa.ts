import { tabuCards, type TabuCard } from "@imprezownia/content";
import { anislowaAction, type CardResult, type Team } from "@imprezownia/shared";
import { pickUnused } from "./pick";
import { other, Squads } from "./squads";
import type { GameCtx, GameModule } from "./types";

export const READY_MS = 20_000;
export const PLAY_MS = 60_000;
export const RECAP_MS = 8_000;
const MAX_TURNS = 5;
const DURATION = { ready: READY_MS, play: PLAY_MS, recap: RECAP_MS };
const POINTS: Record<CardResult, number> = { guessed: 1, taboo: -1, pass: 0 };

export interface AnislowaState {
  squads: Squads;
  turns: number;
  turn: number;
  phase: "ready" | "play" | "recap" | "done";
  deadline: number;
  describerId: string;
  card: TabuCard;
  log: { word: string; result: CardResult }[];
  points: [number, number];
}

const teamAt = (turn: number): Team => (turn % 2 === 0 ? 0 : 1);

function enter(s: AnislowaState, phase: "ready" | "play" | "recap", ctx: GameCtx) {
  s.phase = phase;
  s.deadline = ctx.now + DURATION[phase];
}

const draw = (ctx: GameCtx) => pickUnused(tabuCards, 1, ctx.used, ctx.random)[0]!;

/** Zaczyna najbliższą turę, w której drużyna ma kogoś przy stole. */
function startTurn(s: AnislowaState, from: number, ctx: GameCtx) {
  for (let turn = from; turn < s.turns; turn++) {
    const describer = s.squads.next(teamAt(turn));
    if (!describer) continue;
    s.turn = turn;
    s.describerId = describer;
    s.log = [];
    s.card = draw(ctx);
    return enter(s, "ready", ctx);
  }
  s.phase = "done";
}

function common(s: AnislowaState) {
  return {
    game: "anislowa" as const,
    phase: s.phase === "done" ? ("recap" as const) : s.phase,
    round: s.turn,
    rounds: s.turns,
    describerId: s.describerId,
    team: teamAt(s.turn),
    teamScores: s.points,
    log: s.log,
  };
}

export const anislowa: GameModule<AnislowaState> = {
  id: "anislowa",
  init(ctx) {
    const squads = new Squads(ctx);
    const biggest = Math.max(squads.size(0), squads.size(1));
    const s: AnislowaState = {
      squads,
      // Obie drużyny mają po tyle samo tur; w parach każdy opisuje dwa razy.
      turns: 2 * (biggest <= 2 ? 4 : Math.min(MAX_TURNS, biggest)),
      turn: 0,
      phase: "ready",
      deadline: 0,
      describerId: "",
      card: tabuCards[0]!,
      log: [],
      points: [0, 0],
    };
    startTurn(s, 0, ctx);
    return s;
  },
  onAction(s, playerId, raw, ctx) {
    const parsed = anislowaAction.safeParse(raw);
    if (!parsed.success) return false;
    const a = parsed.data;
    if (a.round !== s.turn || ctx.now > s.deadline) return false;
    const describes = playerId === s.describerId;
    if (a.type === "start") {
      if (s.phase !== "ready" || !describes) return false;
      enter(s, "play", ctx);
      return true;
    }
    if (s.phase !== "play" || a.card !== s.log.length) return false;
    const team = teamAt(s.turn);
    const allowed = a.result === "pass" ? describes : s.squads.teamOf(playerId) === other(team);
    if (!allowed) return false;
    s.log.push({ word: s.card.word, result: a.result });
    s.points[team] += POINTS[a.result];
    s.card = draw(ctx);
    return true;
  },
  onTimer(s, ctx) {
    if (s.phase === "ready") enter(s, "play", ctx);
    else if (s.phase === "play") enter(s, "recap", ctx);
    else if (s.phase === "recap") startTurn(s, s.turn + 1, ctx);
  },
  onPlayersChanged(s, ctx) {
    s.squads.update(ctx);
    if (s.phase === "ready" && !s.squads.isHere(s.describerId)) {
      const id = s.squads.next(teamAt(s.turn));
      if (id) s.describerId = id;
    }
    // Zerwane połączenie w trakcie tury może wrócić, ale usunięta osoba już nie.
    if (s.phase === "play" && s.squads.teamOf(s.describerId) === undefined) enter(s, "recap", ctx);
  },
  timer: (s) => (s.phase === "done" ? null : { deadline: s.deadline, duration: DURATION[s.phase] }),
  /** Tylko start tury; potem wszystko dzieje się na głos i Wodzirej by przeszkadzał. */
  awaited: (s) => (s.phase === "ready" ? { who: [s.describerId], moved: [] } : null),
  isDone: (s) => s.phase === "done",
  scores: (s) => s.squads.scores(s.points),
  screenView: (s) => ({
    ...common(s),
    answeredIds: [],
    scores: Object.fromEntries(s.squads.scores(s.points)),
  }),
  playerView(s, playerId) {
    const role =
      playerId === s.describerId
        ? ("describe" as const)
        : s.squads.teamOf(playerId) === other(teamAt(s.turn))
          ? ("judge" as const)
          : ("guess" as const);
    const { word, forbidden } = s.card;
    const visible = s.phase === "play" && role !== "guess";
    return { ...common(s), role, card: visible ? { index: s.log.length, word, forbidden } : null };
  },
};
