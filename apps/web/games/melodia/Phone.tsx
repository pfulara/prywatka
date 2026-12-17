"use client";
import type { MelodiaPlayerView } from "@imprezownia/shared";
import { useState } from "react";
import { Button } from "@/components/ui";
import { QuizPhone } from "../quiz/Phone";
import type { PhoneGameProps } from "../types";

export function MelodiaPhone({ view, act, ...rest }: PhoneGameProps<MelodiaPlayerView>) {
  const [error, setError] = useState<string | null>(null);

  if (view.phase === "vote")
    return (
      <div className="flex flex-1 flex-col gap-2.5">
        <h2 className="font-display text-3xl">Co puszczamy?</h2>
        {view.categories.map((c, i) => (
          <Button
            key={c}
            tone={view.myChoice === i ? "pomidor" : "cichy"}
            aria-pressed={view.myChoice === i}
            disabled={view.myChoice !== null && view.myChoice !== i}
            className="py-2.5!"
            onClick={async () => {
              if (view.myChoice === null) setError(await act({ type: "vote", round: view.round, choice: i }));
            }}
          >
            {c}
          </Button>
        ))}
        <p className="min-h-7 text-center font-bold" role="status">
          {error ?? (view.myChoice !== null ? "Głos oddany. Czekamy na resztę." : "")}
        </p>
      </div>
    );

  if (view.phase === "ready")
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="font-display text-5xl text-pomidor">Cii…</p>
        <p className="text-xl">Za chwilę zagra telewizor. {view.category}!</p>
      </div>
    );

  // Odpowiadanie wygląda i liczy się tak samo jak w Quizie.
  return (
    <QuizPhone
      {...rest}
      act={(a) => act({ type: "answer", ...(a as object) })}
      view={{ ...view, game: "quiz", phase: view.phase, question: "Co to za nuta?" }}
    />
  );
}
