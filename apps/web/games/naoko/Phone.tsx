"use client";
import { formatNumber, GUESS_DIGITS, plural, type NaokoPlayerView } from "@imprezownia/shared";
import { useState } from "react";
import { Button } from "@/components/ui";
import type { PhoneGameProps } from "../types";

type Props = PhoneGameProps<NaokoPlayerView>;

export function NaokoPhone(props: Props) {
  const { view } = props;
  if (view.answer !== null) {
    const exact = view.myGuess === view.answer;
    const title =
      view.myGuess === null ? "Bez strzału" : exact ? "W punkt!" : view.myPoints! >= 1000 ? "Najbliżej!" : view.myPoints ? "Blisko!" : "Daleko!";
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center" role="status">
        <p className={`font-display text-5xl ${view.myPoints ? "text-morski" : "text-pomidor"}`}>{title}</p>
        {!!view.myPoints && <p className="text-2xl font-bold">+{plural(view.myPoints, "punkt", "punkty", "punktów")}</p>}
        <p className="text-xl">
          Prawda: <b>{formatNumber(view.answer)} {view.unit !== "rok" && view.unit}</b>
        </p>
        {view.myGuess !== null && !exact && (
          <p className="text-lg">
            Twój strzał: <b>{formatNumber(view.myGuess)}</b>, różnica {formatNumber(Math.abs(view.myGuess - view.answer))}
          </p>
        )}
        <p className="text-lg">Razem: {plural(view.myTotal, "punkt", "punkty", "punktów")}</p>
      </div>
    );
  }
  if (view.myGuess !== null)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center" role="status">
        <p className="text-xl">Twój strzał</p>
        <p className="font-display text-5xl break-all text-pomidor">{formatNumber(view.myGuess)}</p>
        <p className="text-lg font-bold">Zapisane. Czekamy na resztę.</p>
      </div>
    );
  // Klucz czyści pole przy nowym pytaniu.
  return <Guess key={view.round} {...props} />;
}

function Guess({ view, act }: Props) {
  const [digits, setDigits] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-1 flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(await act({ round: view.round, guess: Number(digits) }));
        setBusy(false);
      }}
    >
      <p className="text-2xl leading-snug font-bold text-balance">{view.question}</p>
      <label htmlFor="strzal" className="text-lg font-bold">
        {view.unit === "rok" ? "Twój strzał (rok)" : view.unit ? `Twój strzał (${view.unit})` : "Twój strzał"}
      </label>
      {/* Spacje między tysiącami wstawia gra, żeby łatwiej policzyć zera. */}
      <input
        id="strzal"
        autoFocus
        inputMode="numeric"
        value={digits && formatNumber(Number(digits))}
        onChange={(e) => setDigits(e.target.value.replace(/\D/g, "").slice(0, GUESS_DIGITS))}
        autoComplete="off"
        enterKeyHint="send"
        className="-mt-2 w-full rounded-2xl border-3 border-braz bg-papier px-4 py-3 font-display text-4xl tabular-nums"
      />
      <p className="min-h-7 font-bold text-[#a32c18]" role="status">{error}</p>
      <Button type="submit" disabled={busy || !digits} className="text-xl">
        Strzelam
      </Button>
    </form>
  );
}
