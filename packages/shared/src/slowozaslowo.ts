import { z } from "zod";
import type { Team } from "./teams";
import { typedText } from "./text";

export const CLUE_MAX = 20;

/** Numer kroku odrzuca kliknięcia, które dotarły już po zmianie tury. */
const step = z.number().int().nonnegative();
export const slowozaslowoAction = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start"), step }),
  z.object({ type: z.literal("clue"), step, text: typedText(CLUE_MAX).refine((s) => !s.includes(" ")) }),
  /** Poniższe należą do gospodarza. */
  z.object({ type: z.literal("endTurn"), step }),
  z.object({ type: z.literal("award"), step }),
  z.object({ type: z.literal("giveUp"), step }),
]);

export interface Clue {
  team: Team;
  text: string;
}

interface SlowozaslowoCommon {
  game: "slowozaslowo";
  phase: "ready" | "play" | "reveal";
  /** Numer hasła. */
  round: number;
  rounds: number;
  step: number;
  /** Drużyna, której trwa tura. */
  team: Team;
  /** Po jednej osobie z drużyny; obie znają hasło. */
  pair: [string | null, string | null];
  clues: Clue[];
  winner: Team | null;
  teamScores: [number, number];
}

export interface SlowozaslowoScreenView extends SlowozaslowoCommon {
  /** Jawne dopiero po rozstrzygnięciu. */
  word: string | null;
  answeredIds: string[];
  scores: Record<string, number>;
}

export interface SlowozaslowoPlayerView extends SlowozaslowoCommon {
  /** Przed rozstrzygnięciem dostaje je tylko para. */
  word: string | null;
  /** Podpowiedź wpisana w tej turze; można ją poprawić. */
  myClue: string | null;
}
