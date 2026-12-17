import { z } from "zod";

export const GUESS_DIGITS = 12;
export const naokoAction = z.object({
  round: z.number().int().nonnegative(),
  guess: z.number().int().nonnegative().lt(10 ** GUESS_DIGITS),
});
export type NaokoAction = z.infer<typeof naokoAction>;

/** „384 400”, ale „1969”: polski zapis nie dzieli czterech cyfr, więc lata wyglądają dobrze. */
export const formatNumber = (n: number) => n.toLocaleString("pl-PL");

interface NaokoCommon {
  game: "naoko";
  phase: "question" | "reveal";
  round: number;
  rounds: number;
  question: string;
  unit: string;
  /** null dopóki trwa pytanie. */
  answer: number | null;
}

export interface NaokoGuess {
  playerId: string;
  guess: number;
  points: number;
}

export interface NaokoScreenView extends NaokoCommon {
  answeredIds: string[];
  /** Od najbliższego; puste dopóki trwa pytanie. */
  guesses: NaokoGuess[];
  scores: Record<string, number>;
}

export interface NaokoPlayerView extends NaokoCommon {
  myGuess: number | null;
  myPoints: number | null;
  myTotal: number;
}
