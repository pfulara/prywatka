import type { QuizScreenView } from "@imprezownia/shared";
import { useState } from "react";
import { AnswerGrid } from "../quiz/Screen";
import type { ScreenGameProps } from "../types";

export function BajkiScreen({ view, state, left }: ScreenGameProps<QuizScreenView>) {
  const [failed, setFailed] = useState<string | null>(null);
  const reveal = view.correct !== null;
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between text-xl font-bold text-musztarda">
        <span>{view.category}</span>
        <span>
          Postać {view.round + 1} z {view.rounds}
        </span>
      </div>
      <div className="flex min-h-0 flex-1 gap-8">
        {/* Jasne tło, bo część rysunków jest przezroczysta, a ciemne postacie zniknęłyby na kineskopie. */}
        <div className="relative min-w-0 flex-1 rounded-3xl bg-papier text-braz">
          {view.image && failed !== view.image ? (
            // Klucz usuwa poprzednią postać od razu, zanim wczyta się następna.
            <img
              key={view.image}
              src={view.image}
              alt="Postać z bajki"
              onError={() => setFailed(view.image)}
              className="absolute inset-0 size-full object-contain p-4"
            />
          ) : (
            <p className="grid h-full place-items-center p-8 text-center text-3xl font-bold text-balance">
              Obrazek się nie wczytał. Tym razem strzelajcie!
            </p>
          )}
        </div>
        <div className="flex w-[25rem] shrink-0 flex-col justify-between">
          <div className="flex min-h-20 items-center justify-between gap-4">
            <h2 className="font-display text-6xl">{view.question}</h2>
            {!reveal && (
              <div
                className={`grid size-20 shrink-0 place-items-center rounded-full border-8 font-display text-4xl tabular-nums ${left < 5000 ? "border-pomidor" : "border-musztarda"}`}
              >
                {Math.ceil(left / 1000)}
              </div>
            )}
          </div>
          <AnswerGrid view={view} players={state.players} picksBelow stacked />
        </div>
      </div>
    </div>
  );
}
