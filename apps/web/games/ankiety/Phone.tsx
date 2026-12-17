"use client";
import { ANSWER_MAX, TEAMS, type AnkietyPlayerView } from "@imprezownia/shared";
import { useState } from "react";
import { Button } from "@/components/ui";
import type { PhoneGameProps } from "../types";

type Props = PhoneGameProps<AnkietyPlayerView>;

export function AnkietyPhone(props: Props) {
  const { view, state, act } = props;
  const [error, setError] = useState<string | null>(null);
  const me = state.players.find((p) => p.id === state.me);
  const active = state.players.find((p) => p.id === view.activeId);
  const question = <p className="text-2xl leading-snug font-bold text-balance">{view.question}</p>;

  // Klucz czyści pole przy każdym nowym kroku.
  if (view.activeId === state.me && view.phase !== "reveal") return <Answer key={view.step} {...props} />;

  if (view.phase === "buzz" && view.pair.includes(state.me))
    return (
      <div className="flex flex-1 flex-col gap-4">
        {question}
        <button
          type="button"
          onClick={async () => {
            navigator.vibrate?.(60);
            setError(await act({ type: "buzz", step: view.step }));
          }}
          className="min-h-64 flex-1 rounded-[3rem] bg-pomidor font-display text-6xl text-papier shadow-[0_0.6rem_0_#8f2616] active:translate-y-2 active:shadow-none"
        >
          Wiem!
        </button>
        {error && <p role="alert" className="text-center font-bold text-[#a32c18]">{error}</p>}
      </div>
    );

  const together = active && active.team === me?.team;
  const [title, text] =
    view.phase === "reveal"
      ? [
          view.roundWinner === me?.team ? "Runda dla Was!" : "Tym razem nie Wy",
          `${TEAMS[view.roundWinner ?? 0].name}: +${view.pot}`,
        ]
      : view.phase === "buzz"
        ? ["Pojedynek", "Patrz na telewizor i kibicuj swojej drużynie."]
        : view.phase === "duel"
          ? ["Pojedynek", `Odpowiada ${active?.name ?? "?"}. Teraz bez podpowiedzi!`]
          : together
            ? ["Podpowiadaj!", `Wpisuje ${active.name}. Podpowiadaj na głos.`]
            : ["Cisza na sali", `Odpowiada ${active?.name ?? "?"}. Szykujcie się na przejęcie.`];
  return (
    <div className="flex flex-1 flex-col gap-4">
      {question}
      <div className="flex flex-1 flex-col justify-center gap-3" role="status">
        <p className="font-display text-5xl leading-none text-balance text-pomidor">{title}</p>
        <p className="text-xl leading-snug font-medium">{text}</p>
        <p className="text-lg font-bold">{TEAMS.map((t, i) => `${t.name} ${view.teamScores[i]}`).join(" : ")}</p>
      </div>
    </div>
  );
}

function Answer({ view, state, act }: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const repeated = view.last?.result === "repeat" && view.last.playerId === state.me;
  return (
    <form
      className="flex flex-1 flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(await act({ type: "answer", step: view.step, text }));
        setBusy(false);
      }}
    >
      <p className="text-2xl leading-snug font-bold text-balance">{view.question}</p>
      <label htmlFor="odpowiedz" className="text-lg font-bold">
        {view.phase === "steal" ? "Jedna próba na przejęcie! Naradźcie się." : "Twoja odpowiedź"}
      </label>
      <input
        id="odpowiedz"
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={ANSWER_MAX}
        autoComplete="off"
        enterKeyHint="send"
        className="-mt-2 w-full rounded-2xl border-3 border-braz bg-papier px-4 py-3 text-2xl font-bold"
      />
      <p className="min-h-7 font-bold text-[#a32c18]" role="status">
        {error ?? (repeated ? `„${view.last!.text}” już było. Wpisz coś innego.` : "")}
      </p>
      <Button type="submit" disabled={busy || !text.trim()} className="text-xl">
        Odpowiadam
      </Button>
    </form>
  );
}
