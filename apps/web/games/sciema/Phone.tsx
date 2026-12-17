"use client";
import { LIE_MAX, plural, type SciemaPlayerView } from "@imprezownia/shared";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import type { PhoneGameProps } from "../types";
import { Prompt } from "./Prompt";

type Props = PhoneGameProps<SciemaPlayerView>;

export function SciemaPhone(props: Props) {
  const { view } = props;
  if (view.phase === "reveal") return <Result {...props} />;
  // Klucz czyści wpisany tekst i błędy między rundami.
  if (view.phase === "vote") return <Vote key={view.round} {...props} />;
  return <Write key={view.round} {...props} />;
}

const points = (n: number) => plural(n, "punkt", "punkty", "punktów");

function Write({ view, act, left }: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sentLate = useRef(false);
  // Niewysłany tekst nie przepada: na ostatnią chwilę idzie sam.
  useEffect(() => {
    if (view.myLie !== null || busy || sentLate.current || !text.trim() || left <= 0 || left > 700) return;
    sentLate.current = true;
    void act({ type: "lie", round: view.round, text });
  }, [left, text, busy, view.myLie, view.round, act]);
  if (view.myLie !== null)
    return (
      <div className="flex flex-1 flex-col justify-center gap-3" role="status">
        <p className="font-display text-4xl text-morski">Ściema przyjęta</p>
        <p className="text-2xl font-bold break-words">„{view.myLie}”</p>
        <p className="text-xl">Teraz kamienna twarz. Czekamy na resztę.</p>
      </div>
    );
  return (
    <form
      className="flex flex-1 flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(await act({ type: "lie", round: view.round, text }));
        setBusy(false);
      }}
    >
      <p className="text-xl leading-snug font-bold text-balance">
        <Prompt text={view.prompt} />
      </p>
      <label htmlFor="sciema" className="text-lg font-bold">
        Twoja ściema
      </label>
      <input
        id="sciema"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={LIE_MAX}
        autoComplete="off"
        enterKeyHint="send"
        className="-mt-2 w-full rounded-2xl border-3 border-braz bg-papier px-4 py-3 text-xl font-bold"
      />
      <p className="min-h-7 font-bold text-[#a32c18]" role="status">
        {error ?? (view.hitTruth ? "Cii, to akurat prawda! Wpisz coś zmyślonego." : "")}
      </p>
      <Button type="submit" disabled={busy || !text.trim()} className="text-xl">
        Wciskam kit
      </Button>
    </form>
  );
}

function Vote({ view, act }: Props) {
  const [sent, setSent] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const choice = view.myVote ?? sent;
  const pick = async (option: number) => {
    setError(null);
    setSent(option);
    navigator.vibrate?.(30);
    const e = await act({ type: "vote", round: view.round, option });
    if (e) {
      setSent(null);
      setError(e);
    }
  };
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <p className="text-lg leading-snug font-bold text-balance">
        <Prompt text={view.prompt} />
      </p>
      <p className="min-h-7 font-bold" role="status">
        {error ?? (choice !== null ? "Zapisane. Czekamy na resztę." : "Co jest prawdą?")}
      </p>
      {view.options.map((text, i) => {
        const mine = view.myOption === i;
        return (
          <button
            key={i}
            type="button"
            disabled={mine || choice !== null}
            aria-pressed={choice === i}
            onClick={() => pick(i)}
            className={`min-h-14 rounded-2xl border-3 border-braz px-4 py-2 text-left text-lg leading-tight font-bold break-words transition ${choice === i ? "bg-musztarda" : "bg-papier"} ${mine || (choice !== null && choice !== i) ? "opacity-40" : "active:scale-[0.97]"}`}
          >
            {text}
            {mine && <span className="block text-base font-medium">To Twoja ściema</span>}
          </button>
        );
      })}
    </div>
  );
}

function Result({ view, state }: Props) {
  const r = view.result;
  if (!r) return null;
  const names = r.fooledBy.map((id) => state.players.find((p) => p.id === id)?.name).filter(Boolean);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center" role="status">
      <p className={`font-display text-5xl ${r.foundTruth ? "text-morski" : "text-pomidor"}`}>
        {r.foundTruth ? "Sama prawda!" : view.myVote === null ? "Za późno!" : "To ściema!"}
      </p>
      {!r.foundTruth && (
        <p className="text-xl">
          {view.myVote !== null && <>Ten kit wciska: {names.join(", ") || "Wodzirej"}. </>}
          Prawda to: <b>{view.truth}</b>
        </p>
      )}
      {r.fooled > 0 && (
        <p className="text-xl font-bold">
          Na Twoją ściemę nabrało się: {plural(r.fooled, "osoba", "osoby", "osób")}
        </p>
      )}
      <p className="text-2xl font-bold">+{points(r.points)}</p>
      <p className="text-lg">Razem: {points(view.myTotal)}</p>
    </div>
  );
}
