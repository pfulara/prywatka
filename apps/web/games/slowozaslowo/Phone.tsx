"use client";
import { CLUE_MAX, normalizeAnswer, TEAMS, type SlowozaslowoPlayerView } from "@imprezownia/shared";
import { useState } from "react";
import { TEAM_BG } from "@/components/Teams";
import { Button, ConfirmButton } from "@/components/ui";
import type { PhoneGameProps } from "../types";

type Props = PhoneGameProps<SlowozaslowoPlayerView>;

export function SlowozaslowoPhone(props: Props) {
  const { view, state, act } = props;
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
      : view.phase === "ready"
        ? gives
          ? ["Ty zaczynasz", "Wymyśl jedno słowo, które naprowadzi Twoją drużynę."]
          : inPair
            ? ["Znasz hasło", `Zaczyna ${name}. Ty podpowiadasz w następnej turze.`]
            : ["Zaraz zgadujecie", `Zaczyna ${name}.`]
        : gives
          ? ["Twoja podpowiedź", "Powiedz na głos jedno słowo i wpisz je tutaj."]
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
        {/* Klucz czyści pole przy każdej nowej turze. */}
        {view.phase === "play" && gives && <ClueForm key={view.step} {...props} />}
        {view.phase === "ready" && gives && (
          <Button className="text-2xl" onClick={() => send("start")}>
            Start
          </Button>
        )}
        {view.clues.length > 0 && (
          <ol aria-label="Podpowiedzi" className="flex flex-wrap gap-1.5">
            {view.clues.map((c, i) => (
              <li key={i} className={`rounded-lg px-2.5 py-1 font-bold text-papier ${TEAM_BG[c.team]}`}>
                {c.text}
              </li>
            ))}
          </ol>
        )}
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

function ClueForm({ view, act }: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const clue = text.trim();
        if (/\s/.test(clue)) return setError("Tylko jedno słowo!");
        if (normalizeAnswer(clue) === normalizeAnswer(view.word ?? "")) return setError("To jest hasło, nie podpowiedź!");
        setBusy(true);
        const problem = await act({ type: "clue", step: view.step, text: clue });
        setBusy(false);
        setError(problem);
        if (!problem) setText("");
      }}
    >
      <label htmlFor="podpowiedz" className="font-bold">
        {view.myClue ? `Na ekranie: ${view.myClue}. Literówka? Wpisz jeszcze raz.` : "Jedno słowo"}
      </label>
      <div className="flex gap-2">
        <input
          id="podpowiedz"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={CLUE_MAX}
          autoComplete="off"
          enterKeyHint="send"
          className="w-full min-w-0 rounded-2xl border-3 border-braz bg-papier px-3 py-2 text-xl font-bold"
        />
        <Button type="submit" className="px-4!" disabled={busy || !normalizeAnswer(text)}>
          {view.myClue ? "Popraw" : "Pokaż"}
        </Button>
      </div>
      {error && <p role="alert" className="font-bold text-[#a32c18]">{error}</p>}
    </form>
  );
}
