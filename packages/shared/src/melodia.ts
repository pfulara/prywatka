import { z } from "zod";

/** Głos na kategorię i odpowiedź to w obu fazach wybór jednej z opcji. */
export const melodiaAction = z.object({
  type: z.enum(["vote", "answer"]),
  round: z.number().int().nonnegative(),
  choice: z.number().int().min(0).max(19),
});
export type MelodiaAction = z.infer<typeof melodiaAction>;

interface MelodiaCommon {
  game: "melodia";
  phase: "vote" | "ready" | "question" | "reveal";
  round: number;
  rounds: number;
  /** Kategorie do głosowania; puste poza głosowaniem. */
  categories: string[];
  category: string;
  /** Puste, dopóki utwór nie zabrzmi. */
  answers: string[];
  correct: number | null;
}

export interface MelodiaScreenView extends MelodiaCommon {
  /** Fragment do wczytania i odtworzenia. Telefony go nie dostają. */
  clip: string | null;
  votes: number[];
  answeredIds: string[];
  picks: { playerId: string; choice: number; points: number }[];
  scores: Record<string, number>;
}

export interface MelodiaPlayerView extends MelodiaCommon {
  myChoice: number | null;
  myPoints: number | null;
  myTotal: number;
}
