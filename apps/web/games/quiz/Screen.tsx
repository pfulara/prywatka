import type { PublicPlayer, QuizScreenView } from "@imprezownia/shared";
import { Avatar } from "@/components/Avatar";
import { ANSWERS, Shape } from "@/components/ui";
import type { ScreenGameProps } from "../types";

export function QuizScreen({ view, state, left }: ScreenGameProps<QuizScreenView>) {
  const reveal = view.correct !== null;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between text-xl font-bold text-musztarda">
        <span>{view.category}</span>
        <span>
          Pytanie {view.round + 1} z {view.rounds}
        </span>
      </div>
      <div className="flex flex-1 items-center gap-8">
        <h2 className="flex-1 font-display text-[2.9rem] leading-[1.08] text-balance">{view.question}</h2>
        {!reveal && (
          <div
            className={`grid size-24 shrink-0 place-items-center rounded-full border-8 font-display text-5xl tabular-nums ${left < 5000 ? "border-pomidor" : "border-musztarda"}`}
          >
            {Math.ceil(left / 1000)}
          </div>
        )}
      </div>
      <AnswerGrid view={view} players={state.players} />
    </div>
  );
}

/** Odpowiedzi A–D, a po odsłonięciu także kto co wybrał. */
export function AnswerGrid({
  view,
  players,
}: {
  view: Pick<QuizScreenView, "answers" | "correct" | "picks">;
  players: PublicPlayer[];
}) {
  const reveal = view.correct !== null;
  const player = (id: string) => players.find((p) => p.id === id);
  return (
    <ul className="grid grid-cols-2 gap-4">
      {view.answers.map((text, i) => {
        const a = ANSWERS[i]!;
        const good = view.correct === i;
        return (
          <li
            key={i}
            className={`flex min-h-24 items-center gap-4 rounded-3xl px-5 py-2.5 transition duration-500 ${a.bg} ${a.text} ${reveal && !good ? "opacity-35 saturate-50" : ""} ${good ? "scale-[1.01] ring-6 ring-krem" : ""}`}
          >
            <Shape index={i} className="size-9 shrink-0" />
            <span className="font-display text-3xl">{a.letter}</span>
            <span className="flex-1 text-[1.65rem] leading-tight font-bold">{text}</span>
            {reveal && (
              <span className="flex max-w-40 flex-wrap justify-end gap-1">
                {view.picks
                  .filter((p) => p.choice === i)
                  .map((p) => {
                    const who = player(p.playerId);
                    return who && <Avatar key={who.id} id={who.avatar} className="w-8" sad={!good} />;
                  })}
              </span>
            )}
            {good && <span className="sr-only">Poprawna odpowiedź</span>}
          </li>
        );
      })}
    </ul>
  );
}
