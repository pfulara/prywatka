import { z } from "zod";
import { formatNumber } from "./naoko";
import { plural } from "./text";

export const REFLEKS_IDS = ["zielone", "piec", "mlocka", "pokolei", "kolor", "intruz"] as const;
export type RefleksId = (typeof REFLEKS_IDS)[number];

export const TARGET_MS = 5000;
export const TAP_MS = 8000;
export const STROOP_MS = 10_000;

interface Event {
  name: string;
  rule: string;
  /** Ile najdłużej trwa, razem z zapasem na wolniejszy telefon. */
  limit: number;
  /** Zakres wyników możliwych dla człowieka. */
  range: [number, number];
}
export const REFLEKS: Record<RefleksId, Event> = {
  zielone: {
    name: "Zielone!",
    rule: "Dotknij telefonu, gdy zrobi się zielony. Za wcześnie to falstart!",
    limit: 10_000,
    range: [80, 10_000],
  },
  piec: {
    name: "Równo pięć",
    rule: "Włącz zegar i zatrzymaj go jak najbliżej pięciu sekund.",
    limit: 18_000,
    range: [1, 18_000],
  },
  mlocka: {
    name: "Młócka",
    rule: "Klikaj najszybciej, jak umiesz. Osiem sekund od pierwszego kliknięcia.",
    limit: 15_000,
    range: [1, 250],
  },
  pokolei: {
    name: "Po kolei",
    rule: "Dotknij liczb od 1 do 9 po kolei. Pomyłka kosztuje pół sekundy.",
    limit: 25_000,
    range: [500, 60_000],
  },
  kolor: {
    name: "Kolor czy słowo",
    rule: "Wybierz kolor liter, a nie to, co jest napisane. Pomyłka to minus jeden.",
    limit: 13_000,
    range: [-100, 100],
  },
  intruz: {
    name: "Wypatrz intruza",
    rule: "Na każdej z pięciu plansz jedna postać jest inna. Pomyłka kosztuje sekundę.",
    limit: 30_000,
    range: [500, 90_000],
  },
};

export const formatSeconds = (ms: number, digits = 2) =>
  `${(ms / 1000).toLocaleString("pl-PL", { minimumFractionDigits: digits, maximumFractionDigits: digits })} s`;
export function formatResult(event: RefleksId, value: number | null): string {
  if (value === null) return "falstart";
  if (event === "mlocka") return plural(value, "klik", "kliki", "klików");
  if (event === "kolor") return formatNumber(value);
  return formatSeconds(value, event === "zielone" ? 3 : 2);
}

export const refleksAction = z.object({
  round: z.number().int().nonnegative(),
  /** Milisekundy albo liczba trafień, zależnie od konkurencji; null to falstart. */
  value: z.number().int().nullable(),
});
export type RefleksAction = z.infer<typeof refleksAction>;

/** Układ konkurencji, taki sam na każdym telefonie. */
export interface RefleksBoard {
  /** Po ilu ms zapala się zielone. */
  delay: number;
  /** Liczby 1–9 w kolejności pól. */
  order: number[];
  /** Numery kolorów: co jest napisane i jakim kolorem. */
  words: { word: number; ink: number }[];
  /** Numery postaci i pole intruza. */
  crowds: { base: number; odd: number; at: number }[];
}

interface RefleksCommon {
  game: "refleks";
  phase: "ready" | "play" | "reveal";
  round: number;
  rounds: number;
  event: RefleksId;
}
export interface RefleksRow {
  playerId: string;
  value: number | null;
  points: number;
}
export interface RefleksScreenView extends RefleksCommon {
  answeredIds: string[];
  rows: RefleksRow[];
  scores: Record<string, number>;
}
export interface RefleksPlayerView extends RefleksCommon {
  board: RefleksBoard | null;
  done: boolean;
  myValue: number | null;
  myPlace: number | null;
  myPoints: number | null;
  myTotal: number;
}
