"use client";
import { formatResult, plural, REFLEKS, type RefleksPlayerView } from "@imprezownia/shared";
import { useState } from "react";
import type { PhoneGameProps } from "../types";
import { EVENTS } from "./events";

export function RefleksPhone({ view, state, act }: PhoneGameProps<RefleksPlayerView>) {
  const [sent, setSent] = useState<{ round: number; value: number | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { name, rule } = REFLEKS[view.event];
  const mine = sent?.round === view.round ? sent : view.done ? { value: view.myValue } : null;

  if (view.phase === "reveal") {
    const good = !!view.myPoints;
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center" role="status">
        <p className={`font-display text-5xl ${good ? "text-morski" : "text-pomidor"}`}>
          {!view.done ? "Za późno!" : view.myValue === null ? "Falstart!" : `${view.myPlace}. miejsce`}
        </p>
        {view.done && view.myValue !== null && <p className="text-2xl font-bold">{formatResult(view.event, view.myValue)}</p>}
        <p className="text-xl">+{plural(view.myPoints ?? 0, "punkt", "punkty", "punktów")}</p>
        <p className="text-lg">Razem: {plural(view.myTotal, "punkt", "punkty", "punktów")}</p>
      </div>
    );
  }
  if (view.phase === "ready")
    return (
      <div className="flex flex-1 flex-col justify-center gap-3" role="status">
        <p className="font-display text-5xl leading-none text-pomidor">{name}</p>
        <p className="text-xl leading-snug font-medium">{rule}</p>
      </div>
    );
  if (mine || !view.board)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center" role="status">
        <p className="font-display text-5xl text-pomidor">{mine && formatResult(view.event, mine.value)}</p>
        <p className="text-lg font-bold">{error ?? "Zapisane. Czekamy na resztę."}</p>
      </div>
    );
  // Konkurencja liczy czas na telefonie, więc w pauzie znika i po wznowieniu zaczyna się od nowa.
  if (state.pausedAt) return null;
  const Event = EVENTS[view.event];
  return (
    // Bez zaznaczania, przewijania i przybliżania podczas szybkiego stukania.
    <div className="flex flex-1 touch-none flex-col gap-4 select-none">
      <Event
        key={view.round}
        board={view.board}
        done={async (value) => {
          setSent({ round: view.round, value });
          setError(await act({ round: view.round, value }));
        }}
      />
    </div>
  );
}
