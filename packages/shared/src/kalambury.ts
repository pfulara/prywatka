import { z } from "zod";
import { typedText } from "./text";

/** Kartka jest kwadratem 1000 × 1000. */
export const CANVAS = 1000;
export const PEN_COUNT = 5;
/** Limit współrzędnych na rysunek i na jedną paczkę; chroni serwer i łącze. */
export const MAX_COORDS = 16_000;
export const MAX_BATCH = 400;
export const GUESS_MAX = 40;

const round = z.number().int().nonnegative();
export const kalamburyAction = z.discriminatedUnion("type", [
  /**
   * Dopisuje punkty do kreski od pozycji `from`. Powtórzenie tej samej paczki
   * niczego nie psuje, więc telefon może ją bezpiecznie wysłać jeszcze raz.
   */
  z.object({
    type: z.literal("draw"),
    round,
    stroke: z.number().int().min(0).max(2000),
    from: z.number().int().nonnegative().multipleOf(2),
    pen: z.number().int().min(0).max(PEN_COUNT - 1),
    points: z
      .array(z.number().int().min(0).max(CANVAS))
      .min(2)
      .max(MAX_BATCH)
      .refine((p) => p.length % 2 === 0),
  }),
  /** Zostawia tylko pierwsze `strokes` kresek: cofnięcie albo czysta kartka. */
  z.object({ type: z.literal("trim"), round, strokes: z.number().int().nonnegative() }),
  /** Strzał kogoś, kto nie rysuje. Pierwszy trafny kończy rundę. */
  z.object({ type: z.literal("guess"), round, text: typedText(GUESS_MAX) }),
]);
export type KalamburyAction = z.infer<typeof kalamburyAction>;

export interface Stroke {
  pen: number;
  /** x, y, x, y… */
  points: number[];
}

interface KalamburyCommon {
  game: "kalambury";
  phase: "draw" | "reveal";
  round: number;
  rounds: number;
  drawerId: string;
  /** Na telefonie osoby rysującej od razu, u reszty null aż do odsłonięcia. */
  word: string | null;
  guesserId: string | null;
  /** Ostatnie nietrafione strzały, od najstarszego; widzą je wszyscy. */
  guesses: { id: number; playerId: string; text: string }[];
}

export interface KalamburyScreenView extends KalamburyCommon {
  strokes: Stroke[];
  answeredIds: string[];
  scores: Record<string, number>;
}

export interface KalamburyPlayerView extends KalamburyCommon {
  /** Rysunek dostaje tylko osoba rysująca, żeby przetrwał odświeżenie strony. */
  strokes: Stroke[] | null;
  /** Ostatni własny nietrafiony strzał. */
  miss: string | null;
  myTotal: number;
}
