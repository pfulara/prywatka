import { postacie, type Postac } from "@imprezownia/content";
import { pickDistinct, shuffle } from "./pick";
import { quizGame, ROUNDS, type Question } from "./quiz";
import type { GameCtx } from "./types";

/** Trzy imiona zamiast czterech odpowiedzi: dzieci czytają wolniej. */
export const NAMES = 3;

/** Z jednej bajki pada w partii najwyżej jedna postać. */
export const drawCharacters = (ctx: GameCtx): Question[] =>
  pickDistinct(postacie, ROUNDS, (p) => p.film, ctx.used, ctx.random).map((p) => toQuestion(p, ctx.random));

export function toQuestion(p: Postac, random: () => number): Question {
  const others = postacie.filter((x) => x.group === p.group && x.id !== p.id).map((x) => x.name);
  const answers = shuffle([p.name, ...shuffle(others, random).slice(0, NAMES - 1)], random);
  return {
    category: "Postacie z bajek",
    source: p.film,
    question: "Kto to?",
    image: p.url,
    answers,
    correct: answers.indexOf(p.name),
  };
}

export const bajki = quizGame("bajki", drawCharacters);
