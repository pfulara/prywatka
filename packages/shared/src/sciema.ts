import { z } from "zod";

export const LIE_MAX = 36;

const round = z.number().int().nonnegative();
export const sciemaAction = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("lie"),
    round,
    text: z
      .string()
      .transform((s) => s.replace(/[\p{C}\s]+/gu, " ").trim().replace(/[\s.]+$/, ""))
      .pipe(z.string().min(1).max(LIE_MAX)),
  }),
  z.object({ type: z.literal("vote"), round, option: z.number().int().nonnegative() }),
]);
export type SciemaAction = z.infer<typeof sciemaAction>;

interface SciemaCommon {
  game: "sciema";
  phase: "write" | "vote" | "reveal";
  round: number;
  rounds: number;
  /** Zdanie z luką „____”. */
  prompt: string;
  /** Puste, dopóki trwa zmyślanie. */
  options: string[];
  /** null aż do odsłonięcia. */
  truth: string | null;
}

export interface SciemaScreenView extends SciemaCommon {
  /** Kto już zrobił swoje w tej fazie. */
  answeredIds: string[];
  /** Puste aż do odsłonięcia. Brak autorów przy ściemie oznacza Wodzireja. */
  reveal: { text: string; truth: boolean; authorIds: string[]; voterIds: string[] }[];
  scores: Record<string, number>;
}

export interface SciemaPlayerView extends SciemaCommon {
  myLie: string | null;
  /** Wpisana odpowiedź okazała się prawdą; trzeba zmyślić inną. */
  hitTruth: boolean;
  /** Numer własnej ściemy, na którą nie można głosować. */
  myOption: number | null;
  myVote: number | null;
  /** Wynik rundy; null aż do odsłonięcia. */
  result: { points: number; foundTruth: boolean; fooled: number; fooledBy: string[] } | null;
  myTotal: number;
}
