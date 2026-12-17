import { z } from "zod";
import type { Team } from "./teams";

const round = z.number().int().nonnegative();
export const anislowaAction = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start"), round }),
  z.object({
    type: z.literal("card"),
    round,
    /** Numer hasła w turze: dwa szybkie kliknięcia nie zaliczą dwóch haseł. */
    card: z.number().int().nonnegative(),
    result: z.enum(["guessed", "taboo", "pass"]),
  }),
]);
export type CardResult = "guessed" | "taboo" | "pass";

interface AnislowaCommon {
  game: "anislowa";
  phase: "ready" | "play" | "recap";
  /** Numer tury. */
  round: number;
  rounds: number;
  describerId: string;
  team: Team;
  teamScores: [number, number];
  /** Rozstrzygnięte hasła tej tury. */
  log: { word: string; result: CardResult }[];
}

export interface AnislowaScreenView extends AnislowaCommon {
  answeredIds: string[];
  scores: Record<string, number>;
}

export interface AnislowaPlayerView extends AnislowaCommon {
  role: "describe" | "judge" | "guess";
  /** Dostają je tylko osoba opisująca i drużyna przeciwna. */
  card: { index: number; word: string; forbidden: string[] } | null;
}
