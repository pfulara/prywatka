import { szpiegContent, type SzpiegPlace } from "@imprezownia/content";
import { szpiegAction, type SzpiegClaim } from "@imprezownia/shared";
import { solves } from "./match";
import { pickUnused, shuffle } from "./pick";
import type { GameCtx, GameModule } from "./types";

/** Pytania nie mają zegara, ale kto się zgłosi, musi odpowiedzieć. */
export const CLAIM_MS = 30_000;
const GENERIC_PER_ROUND = 6;

export interface SzpiegState {
  round: number;
  phase: "question" | "claim" | "result" | "done";
  deadline: number;
  place: SzpiegPlace;
  spyId: string;
  deck: string[];
  turn: number;
  /** Kolejka odpowiadających; na początku osoba, która odpowiada teraz. */
  queue: string[];
  claim: SzpiegClaim | null;
  delta: 1 | -1 | null;
  totals: Map<string, number>;
}

function deal(ctx: GameCtx) {
  const here = shuffle(ctx.players.filter((p) => p.connected), ctx.random);
  const ids = (here.length ? here : ctx.players).map((p) => p.id);
  const place = pickUnused(szpiegContent.places, 1, ctx.used, ctx.random)[0]!;
  const [first, ...generic] = shuffle(szpiegContent.generic, ctx.random).slice(0, GENERIC_PER_ROUND);
  return {
    phase: "question" as const,
    place,
    spyId: ids[Math.floor(ctx.random() * ids.length)] ?? "",
    // Na rozgrzewkę pytanie ogólne, żeby szpieg nie wpadł od razu.
    deck: [first!, ...shuffle([...generic, ...place.questions], ctx.random)],
    turn: 0,
    queue: ids,
    claim: null,
    delta: null,
  };
}

/** Wyrzuca z kolejki usuniętych, dopisuje nowych i ustawia na początku kogoś obecnego. */
function tidyQueue(s: SzpiegState, ctx: GameCtx) {
  const ids = ctx.players.map((p) => p.id);
  s.queue = s.queue.filter((id) => ids.includes(id));
  s.queue.push(...ids.filter((id) => !s.queue.includes(id)));
  const first = s.queue.findIndex((id) => ctx.players.some((p) => p.id === id && p.connected));
  if (first > 0) s.queue.push(...s.queue.splice(0, first));
}

function nextQuestion(s: SzpiegState, ctx: GameCtx) {
  s.turn++;
  s.queue.push(...s.queue.splice(0, 1));
  tidyQueue(s, ctx);
}

/** Odsłania karty i rozlicza odpowiedź; brak odpowiedzi to pudło. */
function settle(s: SzpiegState, correct: boolean) {
  const id = s.claim!.playerId;
  s.delta = correct ? 1 : -1;
  s.totals.set(id, (s.totals.get(id) ?? 0) + s.delta);
  s.phase = "result";
}

const newRound = (s: SzpiegState, ctx: GameCtx) =>
  Object.assign(s, deal(ctx), { round: s.round + 1 });

function common(s: SzpiegState) {
  const open = s.phase === "result" || s.phase === "done";
  return {
    game: "szpieg" as const,
    phase: s.phase === "done" ? ("result" as const) : s.phase,
    round: s.round,
    turn: s.turn,
    question: s.deck[s.turn % s.deck.length]!,
    askedId: s.queue[0] ?? "",
    claim: s.claim,
    truth: open ? { spyId: s.spyId, place: s.place.name } : null,
    delta: s.delta,
  };
}

export const szpieg: GameModule<SzpiegState> = {
  id: "szpieg",
  init: (ctx) => ({ round: 0, deadline: 0, totals: new Map(), ...deal(ctx) }),
  onAction(s, playerId, raw, ctx) {
    const parsed = szpiegAction.safeParse(raw);
    if (!parsed.success) return false;
    const a = parsed.data;
    if (a.round !== s.round) return false;
    if (a.type === "claim") {
      if (s.phase !== "question") return false;
      s.claim = { playerId, target: playerId === s.spyId ? "place" : "spy", suspectId: null, text: null };
      s.phase = "claim";
      s.deadline = ctx.now + CLAIM_MS;
      return true;
    }
    if (a.type === "accuse" || a.type === "place") {
      if (s.phase !== "claim" || s.claim?.playerId !== playerId || ctx.now > s.deadline) return false;
      if (a.type === "accuse") {
        const known = a.playerId !== playerId && ctx.players.some((p) => p.id === a.playerId);
        if (s.claim.target !== "spy" || !known) return false;
        s.claim.suspectId = a.playerId;
        settle(s, a.playerId === s.spyId);
      } else {
        if (s.claim.target !== "place") return false;
        s.claim.text = a.text;
        settle(s, solves(a.text, { answer: s.place.name, aliases: s.place.aliases }));
      }
      return true;
    }
    if (playerId !== ctx.hostId) return false;
    switch (a.type) {
      case "next":
        if (s.phase !== "question" || a.turn !== s.turn) return false;
        nextQuestion(s, ctx);
        return true;
      case "cancel":
        if (s.phase !== "claim") return false;
        s.claim = null;
        s.phase = "question";
        return true;
      case "accept":
        if (s.phase !== "result" || s.delta !== -1 || !s.claim?.text) return false;
        // Oddaje odjęty punkt i dodaje należny.
        s.totals.set(s.claim.playerId, s.totals.get(s.claim.playerId)! + 2);
        s.delta = 1;
        return true;
      case "again":
        if (s.phase !== "result") return false;
        newRound(s, ctx);
        return true;
      case "finish":
        if (s.phase !== "result") return false;
        s.phase = "done";
        return true;
    }
  },
  /** Oprócz końca czasu na odpowiedź trafia tu tylko „Pomiń” z ekranu. */
  onTimer(s, ctx) {
    if (s.phase === "question") nextQuestion(s, ctx);
    else if (s.phase === "claim") settle(s, false);
    else if (s.phase === "result") newRound(s, ctx);
  },
  onPlayersChanged(s, ctx) {
    const here = (id: string) => ctx.players.some((p) => p.id === id);
    if (s.phase === "result" || s.phase === "done" || !ctx.players.length) return;
    // Bez szpiega runda nie ma sensu, więc rozdajemy od nowa.
    if (!here(s.spyId)) {
      newRound(s, ctx);
      return;
    }
    if (s.claim && !here(s.claim.playerId)) {
      s.claim = null;
      s.phase = "question";
    }
    const asked = s.queue[0];
    tidyQueue(s, ctx);
    if (s.phase === "question" && s.queue[0] !== asked) s.turn++;
  },
  timer: (s) => (s.phase === "claim" ? { deadline: s.deadline, duration: CLAIM_MS } : null),
  isDone: (s) => s.phase === "done",
  scores: (s) => s.totals,
  screenView: (s) => ({ ...common(s), answeredIds: [], scores: Object.fromEntries(s.totals) }),
  playerView: (s, playerId) => ({
    ...common(s),
    place: playerId === s.spyId ? null : s.place.name,
    myTotal: s.totals.get(playerId) ?? 0,
  }),
};
