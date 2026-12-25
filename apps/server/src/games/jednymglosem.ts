import { jednymglosemPrompts } from "@imprezownia/content";
import { jednymglosemAction, type AnswerGroup } from "@imprezownia/shared";
import { answerKey, closeEnough, stems } from "./match";
import { pickUnused } from "./pick";
import type { GameCtx, GameModule } from "./types";

export const ROUNDS = 8;
export const QUESTION_MS = 25_000;
export const REVEAL_MS = 15_000;
/** Po połączeniu odpowiedzi stół dostaje chwilę na obejrzenie zmiany. */
const AFTER_MERGE_MS = 8_000;
const POINTS = 100;

export interface JednymglosemState {
  prompts: typeof jednymglosemPrompts;
  round: number;
  phase: "question" | "reveal" | "done";
  deadline: number;
  answers: Map<string, string>;
  groups: { id: number; text: string; playerIds: string[] }[];
  hostId: string | null;
  totals: Map<string, number>;
}

/** Łączy odpowiedzi różniące się wielkością liter, końcówką albo jedną literówką. */
export function groupAnswers(answers: Map<string, string>): JednymglosemState["groups"] {
  const exact = new Map<string, { text: string; playerIds: string[] }>();
  for (const [id, text] of answers) {
    const key = answerKey(text);
    const g = exact.get(key) ?? { text, playerIds: [] };
    g.playerIds.push(id);
    exact.set(key, g);
  }
  // Najpopularniejszy zapis nadaje grupie nazwę.
  const sorted = [...exact].sort((a, b) => b[1].playerIds.length - a[1].playerIds.length);
  const out: { id: number; text: string; playerIds: string[]; key: string }[] = [];
  for (const [key, g] of sorted) {
    const home = out.find((o) => stems(o.key) === stems(key)) ?? out.find((o) => closeEnough(key, o.key));
    if (home) home.playerIds.push(...g.playerIds);
    else out.push({ id: out.length, key, text: g.text, playerIds: [...g.playerIds] });
  }
  return bySize(out.map(({ id, text, playerIds }) => ({ id, text, playerIds })));
}
const bySize = (groups: JednymglosemState["groups"]) =>
  groups.sort((a, b) => b.playerIds.length - a.playerIds.length);

const worth = (g: { playerIds: string[] }) => (g.playerIds.length - 1) * POINTS;
const pointsOf = (s: JednymglosemState, id: string) => {
  const g = s.phase === "reveal" && s.groups.find((x) => x.playerIds.includes(id));
  return g ? worth(g) : 0;
};

function reveal(s: JednymglosemState, ctx: GameCtx) {
  s.groups = groupAnswers(s.answers);
  s.phase = "reveal";
  s.deadline = ctx.now + REVEAL_MS;
}

function refresh(s: JednymglosemState, ctx: GameCtx) {
  s.hostId = ctx.hostId;
  const present = ctx.players.filter((p) => p.connected);
  if (s.phase === "question" && present.length > 0 && present.every((p) => s.answers.has(p.id))) reveal(s, ctx);
}

function common(s: JednymglosemState) {
  const groups: AnswerGroup[] = s.phase === "reveal" ? s.groups.map((g) => ({ ...g, points: worth(g) })) : [];
  return {
    game: "jednymglosem" as const,
    phase: s.phase === "question" ? ("question" as const) : ("reveal" as const),
    round: s.round,
    rounds: s.prompts.length,
    prompt: s.prompts[s.round]!.prompt,
    groups,
  };
}

export const jednymglosem: GameModule<JednymglosemState> = {
  id: "jednymglosem",
  init: (ctx) => ({
    prompts: pickUnused(jednymglosemPrompts, ROUNDS, ctx.used, ctx.random),
    round: 0,
    phase: "question",
    deadline: ctx.now + QUESTION_MS,
    answers: new Map(),
    groups: [],
    hostId: ctx.hostId,
    totals: new Map(),
  }),
  onAction(s, playerId, raw, ctx) {
    const parsed = jednymglosemAction.safeParse(raw);
    if (!parsed.success || parsed.data.round !== s.round) return false;
    const a = parsed.data;
    if (a.type === "answer") {
      if (s.phase !== "question" || s.answers.has(playerId) || ctx.now > s.deadline) return false;
      s.answers.set(playerId, a.text);
      refresh(s, ctx);
      return true;
    }
    const into = s.groups.find((g) => g.id === a.a);
    const from = s.groups.find((g) => g.id === a.b);
    if (s.phase !== "reveal" || playerId !== ctx.hostId || !into || !from || into === from) return false;
    const [big, small] = into.playerIds.length >= from.playerIds.length ? [into, from] : [from, into];
    big.playerIds.push(...small.playerIds);
    s.groups = bySize(s.groups.filter((g) => g !== small));
    s.deadline = Math.max(s.deadline, ctx.now + AFTER_MERGE_MS);
    return true;
  },
  onTimer(s, ctx) {
    if (s.phase === "question") return reveal(s, ctx);
    if (s.phase !== "reveal") return;
    // Dopiero teraz, bo do tej chwili gospodarz mógł łączyć odpowiedzi.
    for (const g of s.groups) for (const id of g.playerIds) s.totals.set(id, (s.totals.get(id) ?? 0) + worth(g));
    s.groups = [];
    if (s.round + 1 >= s.prompts.length) {
      s.phase = "done";
      return;
    }
    s.round++;
    s.phase = "question";
    s.answers = new Map();
    s.deadline = ctx.now + QUESTION_MS;
  },
  onPlayersChanged: refresh,
  timer(s) {
    if (s.phase === "done") return null;
    return { deadline: s.deadline, duration: s.phase === "question" ? QUESTION_MS : REVEAL_MS };
  },
  awaited: (s, ctx) =>
    s.phase === "question" ? { who: ctx.players.map((p) => p.id), moved: [...s.answers.keys()] } : null,
  isDone: (s) => s.phase === "done",
  scores: (s) => s.totals,
  screenView: (s) => ({
    ...common(s),
    answeredIds: [...s.answers.keys()],
    scores: Object.fromEntries(
      [...new Set([...s.totals.keys(), ...s.answers.keys()])].map((id) => [id, (s.totals.get(id) ?? 0) + pointsOf(s, id)]),
    ),
  }),
  playerView: (s, playerId) => ({
    ...common(s),
    myText: s.answers.get(playerId) ?? null,
    myPoints: s.phase === "reveal" ? pointsOf(s, playerId) : null,
    myTotal: (s.totals.get(playerId) ?? 0) + pointsOf(s, playerId),
    canMerge: s.phase === "reveal" && playerId === s.hostId && s.groups.length > 1,
  }),
};
