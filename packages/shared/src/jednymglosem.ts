import { z } from "zod";
import { ANSWER_MAX } from "./ankiety";

const round = z.number().int().nonnegative();
const text = z
  .string()
  .max(200)
  .transform((s) => s.replace(/[\p{C}\s]+/gu, " ").trim())
  .pipe(z.string().min(1).max(ANSWER_MAX));

export const jednymglosemAction = z.discriminatedUnion("type", [
  z.object({ type: z.literal("answer"), round, text }),
  /** Gospodarz łączy dwie odpowiedzi, które znaczą to samo. */
  z.object({ type: z.literal("merge"), round, a: z.number().int(), b: z.number().int() }),
]);
export type JednymglosemAction = z.infer<typeof jednymglosemAction>;

export interface AnswerGroup {
  /** Stały numer, nie kolejność na liście. */
  id: number;
  text: string;
  playerIds: string[];
  /** Punkty dla każdej osoby w grupie. */
  points: number;
}

interface JednymglosemCommon {
  game: "jednymglosem";
  phase: "question" | "reveal";
  round: number;
  rounds: number;
  prompt: string;
  /** Od najliczniejszej; puste dopóki trwa pytanie. */
  groups: AnswerGroup[];
}
export interface JednymglosemScreenView extends JednymglosemCommon {
  answeredIds: string[];
  scores: Record<string, number>;
}
export interface JednymglosemPlayerView extends JednymglosemCommon {
  myText: string | null;
  myPoints: number | null;
  myTotal: number;
  canMerge: boolean;
}
