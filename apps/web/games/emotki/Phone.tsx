"use client";
import { EMOTKI_MAX, plural, type EmotkiPlayerView } from "@imprezownia/shared";
import { GuessForm } from "@/components/GuessForm";
import type { PhoneGameProps } from "../types";
import { Hint } from "./Screen";

type Props = PhoneGameProps<EmotkiPlayerView>;

export function EmotkiPhone(props: Props) {
  const { view } = props;
  if (view.answer !== null || view.solved)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center" role="status">
        <p className={`font-display text-5xl ${view.solved ? "text-morski" : "text-pomidor"}`}>
          {view.solved ? "Trafione!" : "Nie tym razem"}
        </p>
        {view.solved && <p className="text-2xl font-bold">+{plural(view.myPoints ?? 0, "punkt", "punkty", "punktów")}</p>}
        {view.answer === null ? (
          <p className="text-xl">Cicho sza, reszta jeszcze myśli.</p>
        ) : (
          <>
            <p className="text-xl">
              {view.emoji} <b className="block">{view.answer}</b>
            </p>
            <p className="text-lg">Razem: {plural(view.myTotal, "punkt", "punkty", "punktów")}</p>
          </>
        )}
      </div>
    );
  // Klucz czyści pole przy nowej zagadce.
  return <Guess key={view.round} {...props} />;
}

function Guess({ view, act }: Props) {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <p className="text-center text-5xl leading-tight">{view.emoji}</p>
      {view.hint && <Hint text={view.hint} className="justify-center text-2xl" />}
      <GuessForm
        label={`Co to jest? Kategoria: ${view.category}`}
        max={EMOTKI_MAX}
        submit="Sprawdzam"
        miss={view.miss}
        send={(text) => act({ round: view.round, text })}
      />
    </div>
  );
}
