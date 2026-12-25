import { z } from "zod";
import type { Team } from "./teams";

/** Numer kroku odrzuca kliknięcia, które dotarły już po zmianie tury. */
const step = z.number().int().nonnegative();
/** Podpowiedzi i strzały padają na głos, więc klika tylko gospodarz. */
export const slowozaslowoAction = z.discriminatedUnion("type", [
  z.object({ type: z.literal("endTurn"), step }),
  z.object({ type: z.literal("award"), step }),
  z.object({ type: z.literal("giveUp"), step }),
]);

interface SlowozaslowoCommon {
  game: "slowozaslowo";
  phase: "play" | "reveal";
  /** Numer hasła. */
  round: number;
  rounds: number;
  step: number;
  /** Drużyna, której trwa tura. */
  team: Team;
  /** Po jednej osobie z drużyny; obie znają hasło. */
  pair: [string | null, string | null];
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
}
