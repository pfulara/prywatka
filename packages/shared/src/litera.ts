import { z } from "zod";
import { typedText } from "./text";

/** Polskie litery są osobne: „A” nie odsłania „Ą”. Q, V i X trafiają się w tytułach. */
export const LETTERS = [..."AĄBCĆDEĘFGHIJKLŁMNŃOÓPQRSŚTUVWXYZŹŻ"];
export const SOLUTION_MAX = 60;
/** Zakryte pole w `cells`. */
export const HIDDEN = "_";

/** Numer kroku: spóźnione kliknięcie nie zabierze tury następnej osobie. */
const step = z.number().int().nonnegative();
export const literaAction = z.discriminatedUnion("type", [
  z.object({ type: z.literal("letter"), step, letter: z.enum(LETTERS) }),
  z.object({ type: z.literal("solve"), step, text: typedText(SOLUTION_MAX) }),
]);

export interface LiteraMove {
  playerId: string;
  kind: "hit" | "miss" | "wrong" | "timeout";
  /** Litera albo wpisane hasło. */
  text: string;
}

interface LiteraCommon {
  game: "litera";
  phase: "guess" | "reveal";
  round: number;
  rounds: number;
  step: number;
  category: string;
  /** Hasło wielkimi literami; zakryte litery to „_”. */
  cells: string;
  /** Litery, których w haśle nie ma. */
  misses: string[];
  /** Tyle dostanie osoba, która teraz odgadnie hasło. */
  pool: number;
  activeId: string | null;
  /** Kto odpadł do końca tego hasła. */
  outIds: string[];
  last: LiteraMove | null;
  winnerId: string | null;
}

export interface LiteraScreenView extends LiteraCommon {
  answeredIds: string[];
  scores: Record<string, number>;
}
export interface LiteraPlayerView extends LiteraCommon {
  myTotal: number;
}
