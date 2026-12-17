"use client";
import { plural, type DobranockaPlayerView } from "@imprezownia/shared";
import { useState } from "react";
import { Button } from "@/components/ui";
import type { PhoneGameProps } from "../types";
import { Black } from "./Black";

type Props = PhoneGameProps<DobranockaPlayerView>;

export function DobranockaPhone({ view, state, act }: Props) {
  const name = (id: string | undefined) => state.players.find((p) => p.id === id)?.name ?? "?";
  const judging = view.judgeId === state.me;
  const prompt = (
    <p className="rounded-2xl bg-noc px-4 py-3 text-xl leading-snug font-bold text-balance text-krem">
      <Black text={view.prompt} />
    </p>
  );

  if (view.phase === "reveal") {
    const mine = view.winner?.playerId === state.me;
    return (
      <div className="flex flex-1 flex-col justify-center gap-4" role="status">
        <p className={`font-display text-4xl leading-tight ${mine ? "text-morski" : "text-pomidor"}`}>
          {mine ? "Twoja karta wygrywa!" : view.winner ? `Punkt dla: ${name(view.winner.playerId)}` : "Bez punktu"}
        </p>
        {view.winner && <p className="text-2xl font-bold">„{view.options[view.winner.option]}”</p>}
        <p className="text-lg">Razem: {plural(view.myTotal, "punkt", "punkty", "punktów")}</p>
      </div>
    );
  }
  if (view.phase === "pick" && !judging && view.myCard === null)
    return (
      <Choice
        key={`karty-${view.round}`}
        header={prompt}
        items={view.hand}
        submit="Gram tę kartę"
        onPick={(i) => act({ type: "play", round: view.round, cardId: view.hand[i]!.id })}
      />
    );
  if (view.phase === "judge" && judging)
    return (
      <Choice
        key={`sad-${view.round}`}
        header={prompt}
        items={view.options.map((text, i) => ({ id: String(i), text }))}
        submit="Ta wygrywa"
        onPick={(option) => act({ type: "choose", round: view.round, option })}
      />
    );
  return (
    <div className="flex flex-1 flex-col gap-5" role="status">
      {prompt}
      <div className="flex flex-1 flex-col justify-center gap-3">
        <p className="font-display text-4xl leading-tight text-pomidor">
          {judging ? "Teraz Ty sędziujesz" : view.phase === "judge" ? `Wybiera ${name(view.judgeId)}` : "Karta zagrana"}
        </p>
        <p className="text-xl">
          {judging
            ? "Przeczytaj kartę na głos. Zaraz dostaniesz odpowiedzi."
            : view.phase === "judge"
              ? "Odpowiedzi są na telewizorze. Zachowaj kamienną twarz."
              : "Czekamy na resztę."}
        </p>
        {view.myCard && <p className="text-xl font-bold">„{view.myCard}”</p>}
      </div>
    </div>
  );
}

interface ChoiceProps {
  header: React.ReactNode;
  items: { id: string; text: string }[];
  submit: string;
  onPick: (index: number) => Promise<string | null>;
}

/** Najpierw zaznaczenie, potem zatwierdzenie: przy przewijaniu łatwo kliknąć nie to. */
function Choice({ header, items, submit, onPick }: ChoiceProps) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const index = items.findIndex((x) => x.id === chosen);
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      {header}
      {items.map((x) => (
        <button
          key={x.id}
          type="button"
          aria-pressed={chosen === x.id}
          onClick={() => setChosen(x.id)}
          className={`min-h-12 rounded-2xl border-3 border-braz px-4 py-2 text-left text-lg leading-tight font-bold break-words ${chosen === x.id ? "bg-musztarda" : "bg-papier"}`}
        >
          {x.text}
        </button>
      ))}
      {error && <p role="alert" className="text-center font-bold text-[#a32c18]">{error}</p>}
      <div className="sticky bottom-0 -mx-5 bg-krem px-5 pt-2 pb-3">
        <Button
          className="w-full text-xl"
          disabled={index < 0 || busy}
          onClick={async () => {
            setBusy(true);
            setError(await onPick(index));
            setBusy(false);
          }}
        >
          {submit}
        </Button>
      </div>
    </div>
  );
}
