import { z } from "zod";

const round = z.number().int().nonnegative();
export const dobranockaAction = z.discriminatedUnion("type", [
  z.object({ type: z.literal("play"), round, cardId: z.string() }),
  /** Wybór sędziego. */
  z.object({ type: z.literal("choose"), round, option: z.number().int().nonnegative() }),
]);
export type DobranockaAction = z.infer<typeof dobranockaAction>;

interface DobranockaCommon {
  game: "dobranocka";
  phase: "pick" | "judge" | "reveal";
  round: number;
  rounds: number;
  /** Pytanie albo zdanie z luką „____”. */
  prompt: string;
  judgeId: string;
  /** Zagrane karty bez autorów; puste, dopóki trwa wybieranie. */
  options: string[];
  /** null aż do odsłonięcia albo gdy sędzia nie wybrał. */
  winner: { option: number; playerId: string } | null;
}

export interface DobranockaScreenView extends DobranockaCommon {
  answeredIds: string[];
  scores: Record<string, number>;
}

export interface DobranockaPlayerView extends DobranockaCommon {
  hand: { id: string; text: string }[];
  myCard: string | null;
  myTotal: number;
}
