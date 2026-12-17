import { z } from "zod";
import { typedText } from "./text";

export const EMOTKI_MAX = 60;
export const emotkiAction = z.object({
  round: z.number().int().nonnegative(),
  text: typedText(EMOTKI_MAX),
});
export type EmotkiAction = z.infer<typeof emotkiAction>;

interface EmotkiCommon {
  game: "emotki";
  /** „hint” to druga połowa zagadki, już z podpowiedzią. */
  phase: "question" | "hint" | "reveal";
  round: number;
  rounds: number;
  category: string;
  emoji: string;
  /** Pierwsza litera i kreski za resztę. */
  hint: string | null;
  answer: string | null;
}
export interface EmotkiScreenView extends EmotkiCommon {
  /** Kto już trafił. */
  answeredIds: string[];
  picks: { playerId: string; points: number }[];
  scores: Record<string, number>;
}
export interface EmotkiPlayerView extends EmotkiCommon {
  solved: boolean;
  /** Ostatnie własne pudło; nikt inny go nie widzi. */
  miss: string | null;
  myPoints: number | null;
  myTotal: number;
}
