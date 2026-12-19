"use client";
import { HIDDEN, LETTERS, SOLUTION_MAX, type LiteraPlayerView } from "@imprezownia/shared";
import { useState } from "react";
import { GuessForm } from "@/components/GuessForm";
import { Button } from "@/components/ui";
import type { PhoneGameProps } from "../types";

type Props = PhoneGameProps<LiteraPlayerView>;

const Cells = ({ cells }: { cells: string }) => (
  <p aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-lg leading-tight font-bold">
    {cells.split(" ").map((word, i) => (
      <span key={i} className="tracking-[0.15em]">
        {word.replaceAll(HIDDEN, "＿")}
      </span>
    ))}
  </p>
);

export function LiteraPhone(props: Props) {
  const { view, state } = props;
  // Klucz zamyka okno hasła i czyści błędy przy każdej nowej turze.
  if (view.phase === "guess" && view.activeId === state.me) return <Turn key={view.step} {...props} />;

  const name = (id: string | null) => state.players.find((p) => p.id === id)?.name ?? "?";
  const mine = view.last?.playerId === state.me ? view.last : null;
  const [title, text] =
    view.phase === "reveal"
      ? [
          view.winnerId === state.me ? `+${view.pool} dla Ciebie!` : view.winnerId ? "Hasło odgadnięte" : "Nikt nie odgadł",
          view.winnerId && view.winnerId !== state.me ? `${name(view.winnerId)} zgarnia ${view.pool}.` : "Zaraz następne hasło.",
        ]
      : view.outIds.includes(state.me)
        ? ["Odpadasz", "To nie było to hasło. Wracasz do gry przy następnym."]
        : [
            mine?.kind === "hit" ? `Jest „${mine.text}”!` : mine?.kind === "miss" ? `Nie ma „${mine.text}”` : "Chwila przerwy",
            `Teraz ${name(view.activeId)}. Myśl nad hasłem i nie zdradzaj go na głos!`,
          ];
  return (
    <div className="flex flex-1 flex-col justify-center gap-5">
      <div role="status">
        <p className="font-display text-5xl leading-none text-balance text-pomidor">{title}</p>
        <p className="mt-3 text-xl leading-snug font-medium break-words">{text}</p>
      </div>
      <Cells cells={view.cells} />
      <p className="text-lg font-bold">Twoje punkty w tej grze: {view.myTotal}</p>
    </div>
  );
}

function Turn({ view, act }: Props) {
  const [solving, setSolving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const prompt = (
    <>
      <p className="font-bold">
        {view.category}. W puli: {view.pool}
      </p>
      <Cells cells={view.cells} />
    </>
  );

  if (solving)
    return (
      <div className="flex flex-1 flex-col gap-3">
        {prompt}
        <GuessForm
          label="Całe hasło. Jedna próba, a pudło oznacza, że odpadasz!"
          max={SOLUTION_MAX}
          submit="Zgaduję"
          send={(text) => act({ type: "solve", step: view.step, text })}
        />
        <Button tone="cichy" onClick={() => setSolving(false)}>
          Wolę literę
        </Button>
      </div>
    );

  return (
    <div className="flex flex-1 flex-col gap-3">
      {prompt}
      <p className="font-display text-2xl leading-none text-pomidor">Twoja kolej! Wybierz literę</p>
      <div className="grid grid-cols-7 gap-1.5">
        {LETTERS.map((letter) => {
          const missed = view.misses.includes(letter);
          return (
            <button
              key={letter}
              type="button"
              aria-label={`Litera ${letter}`}
              disabled={busy || missed || view.cells.includes(letter)}
              onClick={async () => {
                navigator.vibrate?.(30);
                setBusy(true);
                setError(await act({ type: "letter", step: view.step, letter }));
                setBusy(false);
              }}
              className={`h-11 rounded-xl border-2 border-braz bg-papier text-xl font-bold active:bg-musztarda disabled:border-braz/20 disabled:opacity-40 ${missed ? "line-through" : ""}`}
            >
              {letter}
            </button>
          );
        })}
      </div>
      <Button tone="morski" onClick={() => setSolving(true)}>
        Znam hasło!
      </Button>
      {error && <p role="alert" className="text-center font-bold text-[#a32c18]">{error}</p>}
    </div>
  );
}
