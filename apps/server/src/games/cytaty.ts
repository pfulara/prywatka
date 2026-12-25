import { cytaty as quotes, type Cytat } from "@imprezownia/content";
import { pickUnused, shuffle } from "./pick";
import { quizGame, ROUNDS, type Question } from "./quiz";
import type { GameCtx } from "./types";

const LABELS: Record<Cytat["group"], string> = {
  "polski film": "Polski film",
  "polski serial": "Polski serial",
  bajka: "Bajka",
  film: "Film ze świata",
};
const seriesOf = (q: Cytat) => q.series ?? q.title;

/** Jeden tytuł (albo seria) pada w partii najwyżej raz. */
export function drawQuotes(ctx: GameCtx): Question[] {
  const seen = new Set<string>();
  return Array.from({ length: ROUNDS }, () => {
    const [q] = pickUnused(quotes.filter((x) => !seen.has(seriesOf(x))), 1, ctx.used, ctx.random);
    seen.add(seriesOf(q!));
    return toQuestion(q!, ctx.random);
  });
}

export function toQuestion(q: Cytat, random: () => number): Question {
  // Z każdej serii najwyżej jeden tytuł, bo para z tej samej od razu wyglądałaby na zmyłkę.
  const others = new Map<string, string>();
  for (const x of shuffle(quotes, random))
    if (x.group === q.group && seriesOf(x) !== seriesOf(q)) others.set(seriesOf(x), x.title);
  const answers = shuffle([q.title, ...shuffle([...others.values()], random).slice(0, 3)], random);
  return { category: LABELS[q.group], question: `„${q.quote}”`, answers, correct: answers.indexOf(q.title) };
}

export const cytaty = quizGame("cytaty", drawQuotes);
