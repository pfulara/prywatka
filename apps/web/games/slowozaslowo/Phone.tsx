"use client";
import { TEAMS, type SlowozaslowoPlayerView } from "@imprezownia/shared";
import { useState } from "react";
import { Button, ConfirmButton } from "@/components/ui";
import type { PhoneGameProps } from "../types";

export function SlowozaslowoPhone({ view, state, act }: PhoneGameProps<SlowozaslowoPlayerView>) {
  const [error, setError] = useState<string | null>(null);
  const me = state.players.find((p) => p.id === state.me);
  const giver = state.players.find((p) => p.id === view.pair[view.team]);
  const gives = giver?.id === state.me;
  const inPair = view.pair.includes(state.me);
  const myTurn = me?.team === view.team;
  const send = async (type: string) => {
    navigator.vibrate?.(30);
    setError(await act({ type, step: view.step }));
  };

  const name = giver?.name ?? "?";
  const [title, text] =
    view.phase === "reveal"
      ? [
          view.winner === null ? "Nikt nie zgadł" : view.winner === me?.team ? "Punkt dla Was!" : "Punkt dla rywali",
          `Hasło to: ${view.word}.`,
        ]
      : gives
        ? ["Twoja podpowiedź", "Powiedz na głos jedno słowo. Nie zdradź hasła!"]
        : inPair
          ? ["Czekaj na turę", `Podpowiada ${name}. Szykuj swoje słowo i nie zdradź hasła!`]
          : myTurn
            ? ["Zgaduj!", `Podpowiada ${name}. Mów na głos, co to może być.`]
            : ["Słuchaj uważnie", `Podpowiada ${name}. Zaraz Wasza kolej.`];

  return (
    <div className="flex flex-1 flex-col gap-4">
      {inPair && view.phase !== "reveal" && (
        <div className="rounded-3xl border-3 border-braz bg-musztarda px-3 py-4 text-center">
          <p className="font-bold">Hasło, tylko dla Ciebie</p>
          <p data-testid="haslo" className="font-display text-3xl leading-tight break-words">
            {view.word}
          </p>
        </div>
      )}
      <div className="flex flex-1 flex-col justify-center gap-3">
        <div role="status">
          <p className="font-display text-4xl leading-none text-balance text-pomidor">{title}</p>
          <p className="mt-3 text-xl leading-snug font-medium break-words">{text}</p>
        </div>
        <p className="text-lg font-bold">{TEAMS.map((t, i) => `${t.name} ${view.teamScores[i]}`).join(" : ")}</p>
      </div>
      {me?.isHost && view.phase === "play" && (
        <div className="flex flex-col gap-3">
          <p className="font-bold">Jesteś gospodarzem. Teraz grają {TEAMS[view.team].name}:</p>
          <div className="grid grid-cols-2 gap-3">
            <Button tone="morski" className="min-h-20 px-2!" onClick={() => send("award")}>
              Przyznaj punkt
            </Button>
            <Button tone="musztarda" className="min-h-20 px-2!" onClick={() => send("endTurn")}>
              Zakończ turę
            </Button>
          </div>
          <ConfirmButton tone="cichy" confirmText="Bez punktu, na pewno?" onConfirm={() => send("giveUp")}>
            Odkryj hasło
          </ConfirmButton>
        </div>
      )}
      {error && <p role="alert" className="text-center font-bold text-[#a32c18]">{error}</p>}
    </div>
  );
}
