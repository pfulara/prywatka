import { z } from "zod";
import { typedText } from "./text";

export const PLACE_MAX = 40;
const round = z.number().int().nonnegative();
export const szpiegAction = z.discriminatedUnion("type", [
  /** „Wiem, kto jest szpiegiem” albo „Znam miejsce”, zależnie od kartki. Zatrzymuje pytania. */
  z.object({ type: z.literal("claim"), round }),
  /** Odpowiedź osoby, która się zgłosiła: wskazany szpieg albo wpisane miejsce. */
  z.object({ type: z.literal("accuse"), round, playerId: z.string() }),
  z.object({ type: z.literal("place"), round, text: typedText(PLACE_MAX) }),
  // Reszta należy do gospodarza. Numer pytania chroni przed podwójnym kliknięciem.
  z.object({ type: z.literal("next"), round, turn: z.number().int().nonnegative() }),
  z.object({ type: z.literal("cancel"), round }),
  /** Szpieg wpisał synonim, którego gra nie zna. */
  z.object({ type: z.literal("accept"), round }),
  z.object({ type: z.literal("again"), round }),
  z.object({ type: z.literal("finish"), round }),
]);
export type SzpiegAction = z.infer<typeof szpiegAction>;

export interface SzpiegClaim {
  playerId: string;
  target: "spy" | "place";
  /** Wskazana osoba albo wpisane miejsce; null przed odpowiedzią i po upływie czasu. */
  suspectId: string | null;
  text: string | null;
}

interface SzpiegCommon {
  game: "szpieg";
  /** question: pytania, claim: ktoś odpowiada na telefonie, result: odsłonięte karty i punkt */
  phase: "question" | "claim" | "result";
  round: number;
  turn: number;
  question: string;
  askedId: string;
  claim: SzpiegClaim | null;
  /** null, dopóki karty są zakryte. */
  truth: { spyId: string; place: string } | null;
  /** Przyznany punkt; null przed odpowiedzią. */
  delta: 1 | -1 | null;
}

export interface SzpiegScreenView extends SzpiegCommon {
  answeredIds: string[];
  scores: Record<string, number>;
}

export interface SzpiegPlayerView extends SzpiegCommon {
  /** Miejsce z kartki; null oznacza szpiega. */
  place: string | null;
  myTotal: number;
}
