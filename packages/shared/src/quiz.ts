import { z } from "zod";

export const quizAction = z.object({
  /** Numer pytania chroni przed kliknięciem, które dotarło już po zmianie pytania. */
  round: z.number().int().nonnegative(),
  choice: z.number().int().min(0).max(3),
});
export type QuizAction = z.infer<typeof quizAction>;

/** Cytaty z filmów i Postacie z bajek to też quizy, więc mają te same akcje i widoki. */
interface QuizCommon {
  game: "quiz" | "cytaty" | "bajki";
  phase: "question" | "reveal";
  round: number;
  rounds: number;
  category: string;
  question: string;
  answers: string[];
  /** null dopóki trwa pytanie. */
  correct: number | null;
}

export interface QuizScreenView extends QuizCommon {
  /** Obrazek do pytania. Telefon go nie dostaje, bo nazwa pliku zdradza odpowiedź. */
  image: string | null;
  answeredIds: string[];
  /** Puste dopóki trwa pytanie. */
  picks: { playerId: string; choice: number; points: number }[];
  scores: Record<string, number>;
}

export interface QuizPlayerView extends QuizCommon {
  myChoice: number | null;
  myPoints: number | null;
  myTotal: number;
}
