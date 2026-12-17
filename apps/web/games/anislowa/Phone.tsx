"use client";
import { TEAMS, type AnislowaPlayerView, type CardResult } from "@imprezownia/shared";
import { useState } from "react";
import { Button } from "@/components/ui";
import type { PhoneGameProps } from "../types";

type Props = PhoneGameProps<AnislowaPlayerView>;

export function AnislowaPhone({ view, state, act }: Props) {
  const [error, setError] = useState<string | null>(null);
  const describer = state.players.find((p) => p.id === view.describerId)?.name ?? "?";
  const send = async (action: object) => {
    navigator.vibrate?.(30);
    setError(await act({ round: view.round, ...action }));
  };

  if (view.card) {
    const { index, word, forbidden } = view.card;
    const settle = (result: CardResult) => send({ type: "card", card: index, result });
    return (
      <div className="flex flex-1 flex-col gap-4">
        <p className="text-lg leading-snug font-bold">
          {view.role === "describe" ? "Opisz to hasło swojej drużynie:" : `Pilnuj, co mówi ${describer}:`}
        </p>
        <div className="overflow-hidden rounded-3xl border-3 border-braz bg-papier text-center">
          <p data-testid="haslo" className="bg-musztarda px-3 py-4 font-display text-3xl leading-tight break-words">
            {word}
          </p>
          <ul aria-label="Zakazane słowa" className="flex flex-col gap-1.5 py-4 text-xl font-bold text-[#a32c18]">
            {forbidden.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
        {view.role === "describe" ? (
          <Button tone="cichy" onClick={() => settle("pass")}>
            Pas, następne
          </Button>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Button tone="morski" className="min-h-24 px-2! text-xl" onClick={() => settle("guessed")}>
              Zgadnięte
            </Button>
            <Button className="min-h-24 px-2! text-xl" onClick={() => settle("taboo")}>
              Zakazane słowo
            </Button>
          </div>
        )}
        {error && <p role="alert" className="text-center font-bold text-[#a32c18]">{error}</p>}
      </div>
    );
  }

  const [title, text] =
    view.phase === "recap"
      ? ["Koniec tury", "Wynik jest na telewizorze."]
      : view.phase === "play"
        ? ["Zgaduj!", `Opisuje ${describer}. Krzycz, co to jest!`]
        : view.role === "describe"
          ? ["Teraz Ty opisujesz", "Nie używaj zakazanych słów ani ich odmian. Masz 60 sekund."]
          : view.role === "judge"
            ? ["Teraz pilnujesz", `Opisuje ${describer}. Klikaj „Zgadnięte” albo „Zakazane słowo”.`]
            : ["Zaraz zgadujesz", `Opisuje ${describer}.`];
  return (
    <div className="flex flex-1 flex-col justify-center gap-3">
      <div role="status">
        <p className="font-display text-5xl leading-none text-balance text-pomidor">{title}</p>
        <p className="mt-3 text-xl leading-snug font-medium">{text}</p>
        <p className="mt-3 text-lg font-bold">
          {TEAMS.map((t, i) => `${t.name} ${view.teamScores[i]}`).join(" : ")}
        </p>
      </div>
      {view.phase === "ready" && view.role === "describe" && (
        <Button className="mt-4 text-2xl" onClick={() => send({ type: "start" })}>
          Start
        </Button>
      )}
      {error && <p role="alert" className="text-center font-bold text-[#a32c18]">{error}</p>}
    </div>
  );
}
