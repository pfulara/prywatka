import { normalizeAnswer } from "@imprezownia/shared";

/** Postać do porównań; same emoji zostają dosłownie. */
export const answerKey = (text: string) => normalizeAnswer(text) || text;

/** Najwyżej jedna literówka: zamiana, brak albo nadmiar znaku. */
export function oneTypo(a: string, b: string): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (long.length - short.length > 1) return false;
  let i = 0;
  while (i < short.length && short[i] === long[i]) i++;
  return short.slice(short.length === long.length ? i + 1 : i) === long.slice(i + 1);
}

/** W krótkich słowach i liczbach jedna litera zmienia sens. */
export const closeEnough = (said: string, target: string) =>
  said === target || (target.length >= 6 && !/\d/.test(target) && oneTypo(said, target));

/** Zgrubnie ucina końcówkę fleksyjną: „kawę”, „kawy” i „kawa” to to samo. */
const stem = (word: string) =>
  word.replace(/^(.{3,}?)(ami|iem|ach|ego|owi|em|om|ow|ie|ia|[aeiouy])$/, "$1");
export const stems = (key: string) => key.split(" ").map(stem).join(" ");

/** Błędy ortograficzne brzmią tak samo: „krul” to „król”, a „jerz” to „jeż”. */
const sound = (text: string) =>
  answerKey(text.toLocaleLowerCase("pl").replaceAll("ó", "u").replaceAll("rz", "ż").replaceAll("ch", "h"));

/**
 * Cała odpowiedź, najwyżej z literówką, błędem ortograficznym albo inną końcówką. W długich przysłowiach wystarczy większość słów,
 * ale pojedyncze słowo z krótkiego tytułu to za mało.
 */
export function solves(text: string, target: { answer: string; aliases: string[] }): boolean {
  const said = answerKey(text);
  const words = new Set(stems(said).split(" "));
  if ([target.answer, ...target.aliases].some((x) => sound(x) === sound(text))) return true;
  return [target.answer, ...target.aliases].map(answerKey).some((key) => {
    if (closeEnough(said, key) || closeEnough(said.replaceAll(" ", ""), key.replaceAll(" ", ""))) return true;
    if (stems(said) === stems(key)) return true;
    const wanted = stems(key).split(" ");
    return wanted.length >= 4 && wanted.filter((w) => words.has(w)).length >= wanted.length * 0.7;
  });
}

/** Szuka odpowiedzi na tablicy, od dopasowań pewnych do luźnych. Zwraca numer albo -1. */
export function findAnswer(text: string, answers: { text: string; aliases: string[] }[]): number {
  const said = answerKey(text);
  const saidStems = stems(said);
  const words = saidStems.split(" ");
  const keys = answers.map((a) => [a.text, ...a.aliases].map(answerKey));
  const tests: ((key: string) => boolean)[] = [
    (k) => k === said,
    (k) => stems(k) === saidStems,
    (k) => closeEnough(said, k),
    // „mokry ręcznik” to nadal ręcznik
    (k) => words.length <= 4 && k.length >= 4 && !k.includes(" ") && words.includes(stem(k)),
  ];
  for (const test of tests) {
    const i = keys.findIndex((list) => list.some(test));
    if (i >= 0) return i;
  }
  return -1;
}
