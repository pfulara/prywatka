"use client";
import { plural, type QuizPlayerView } from "@imprezownia/shared";
import { useState } from "react";
import { ANSWERS, Shape } from "@/components/ui";
import type { PhoneGameProps } from "../types";

export function QuizPhone({ view, act }: PhoneGameProps<QuizPlayerView>) {
  const [sent, setSent] = useState<{ round: number; choice: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (view.correct !== null) {
    const good = view.myChoice === view.correct;
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center" role="status">
        <p className={`font-display text-5xl ${good ? "text-morski" : "text-pomidor"}`}>
          {good ? "Dobrze!" : view.myChoice === null ? "Za późno!" : "Pudło!"}
        </p>
        {good ? (
          <p className="text-2xl font-bold">+{plural(view.myPoints ?? 0, "punkt", "punkty", "punktów")}</p>
        ) : (
          <p className="text-xl">
            Poprawna odpowiedź: <b>{view.answers[view.correct]}</b>
          </p>
        )}
        <p className="text-lg">Razem: {plural(view.myTotal, "punkt", "punkty", "punktów")}</p>
      </div>
    );
  }

  const choice = view.myChoice ?? (sent?.round === view.round ? sent.choice : null);
  const pick = async (i: number) => {
    if (choice !== null) return;
    setError(null);
    setSent({ round: view.round, choice: i });
    navigator.vibrate?.(30);
    const e = await act({ round: view.round, choice: i });
    if (e) {
      setSent(null);
      setError(e);
    }
  };
  return (
    <div className="flex flex-1 flex-col gap-3">
      <p className="text-lg leading-snug font-bold text-balance">{view.question}</p>
      {view.answers.map((text, i) => {
        const a = ANSWERS[i]!;
        return (
          <button
            key={i}
            type="button"
            disabled={choice !== null}
            aria-pressed={choice === i}
            onClick={() => pick(i)}
            className={`flex min-h-20 flex-1 items-center gap-4 rounded-3xl px-5 text-left transition ${a.bg} ${a.text} ${choice === null ? "active:scale-[0.97]" : choice === i ? "ring-5 ring-braz" : "opacity-30"}`}
          >
            <Shape index={i} className="size-8 shrink-0" />
            <span className="font-display text-3xl">{a.letter}</span>
            <span className="text-xl leading-tight font-bold">{text}</span>
          </button>
        );
      })}
      <p className="min-h-7 text-center font-bold" role="status">
        {error ?? (choice !== null ? "Zapisane. Czekamy na resztę." : "")}
      </p>
    </div>
  );
}
