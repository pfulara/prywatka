import { z } from "zod";
import type { Team } from "./teams";

export const ANSWER_MAX = 40;

/** Numer kroku odrzuca kliknięcia, które dotarły już po zmianie sytuacji. */
const step = z.number().int().nonnegative();
export const ankietyAction = z.discriminatedUnion("type", [
  z.object({ type: z.literal("buzz"), step }),
  z.object({
    type: z.literal("answer"),
    step,
    text: z
      .string()
      .transform((s) => s.replace(/[\p{C}\s]+/gu, " ").trim())
      .pipe(z.string().min(1).max(ANSWER_MAX)),
  }),
]);

interface AnkietyCommon {
  game: "ankiety";
  /** buzz: kto pierwszy, duel: odpowiedzi z pojedynku, play: odgadywanie, steal: przejęcie */
  phase: "buzz" | "duel" | "play" | "steal" | "reveal";
  round: number;
  rounds: number;
  step: number;
  question: string;
  /** Od najpopularniejszej; null to nadal zakryta odpowiedź. */
  board: ({ text: string; points: number; found: boolean } | null)[];
  /** Para z pojedynku: po jednej osobie z drużyny. */
  pair: (string | null)[];
  /** Kto teraz wpisuje odpowiedź. */
  activeId: string | null;
  /** Drużyna, do której należy tablica. */
  owner: Team | null;
  misses: number;
  pot: number;
  multiplier: number;
  last: { playerId: string; text: string; result: "hit" | "miss" | "repeat" } | null;
  roundWinner: Team | null;
  teamScores: [number, number];
}

export interface AnkietyScreenView extends AnkietyCommon {
  answeredIds: string[];
  scores: Record<string, number>;
}

export type AnkietyPlayerView = AnkietyCommon;
