import { z } from "zod";

/** Sprowadza odpowiedź do postaci porównywalnej: bez wielkości liter, polskich znaków i interpunkcji. */
export function normalizeAnswer(text: string): string {
  return text
    .toLocaleLowerCase("pl")
    .replaceAll("ł", "l")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** „1 punkt”, „3 punkty”, „12 punktów”. */
export function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return `${n} ${one}`;
  const lastTwo = n % 100;
  const last = n % 10;
  const isFew = last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14);
  return `${n} ${isFew ? few : many}`;
}

/** Odpowiedź z telefonu: bez znaków sterujących i podwójnych spacji, niepusta. */
export const typedText = (max: number) =>
  z
    .string()
    .max(200)
    .transform((s) => s.replace(/[\p{C}\s]+/gu, " ").trim())
    .pipe(z.string().min(1).max(max));
