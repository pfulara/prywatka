"use client";
import { ANSWER_MAX, plural, type JednymglosemPlayerView } from "@imprezownia/shared";
import { useState } from "react";
import { Button } from "@/components/ui";
import type { PhoneGameProps } from "../types";

type Props = PhoneGameProps<JednymglosemPlayerView>;

export function JednymglosemPhone(props: Props) {
  const { view } = props;
  if (view.phase === "reveal") return <Reveal key={view.round} {...props} />;
  if (view.myText !== null)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center" role="status">
        <p className="text-xl">Twoja odpowiedź</p>
        <p className="font-display text-4xl break-words text-pomidor">{view.myText}</p>
        <p className="text-lg font-bold">Zapisane. Czekamy na resztę.</p>
      </div>
    );
  // Klucz czyści pole przy nowym haśle.
  return <Answer key={view.round} {...props} />;
}

function Reveal({ view, act }: Props) {
  const [first, setFirst] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mine = view.groups.find((g) => g.text === view.myText) ?? null;
  const others = (view.myPoints ?? 0) / 100;
  const chosen = view.groups.some((g) => g.id === first) ? first : null;
  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center" role="status">
        <p className={`font-display text-5xl ${others ? "text-morski" : "text-pomidor"}`}>
          {others ? "Jednym głosem!" : view.myText === null ? "Bez głosu" : "Solówka"}
        </p>
        {others > 0 && <p className="text-2xl font-bold">+{plural(view.myPoints!, "punkt", "punkty", "punktów")}</p>}
        <p className="text-xl">
          {others
            ? `Tak samo: jeszcze ${plural(others, "osoba", "osoby", "osób")}.`
            : view.myText === null
              ? "Tym razem bez odpowiedzi."
              : `Nikt więcej nie wpisał „${mine?.text ?? view.myText}”.`}
        </p>
        <p className="text-lg">Razem: {plural(view.myTotal, "punkt", "punkty", "punktów")}</p>
      </div>
      {view.canMerge && (
        <section aria-label="Łączenie odpowiedzi" className="flex flex-col gap-2.5">
          <p className="leading-snug font-bold">
            {chosen === null ? "Coś znaczy to samo? Dotknij dwóch odpowiedzi, żeby je połączyć." : "Teraz dotknij drugiej."}
          </p>
          <div className="flex flex-wrap gap-2">
            {view.groups.map((g) => (
              <Button
                key={g.id}
                tone={chosen === g.id ? "pomidor" : "cichy"}
                aria-pressed={chosen === g.id}
                className="max-w-full px-4! py-2! break-words"
                onClick={async () => {
                  if (chosen === null) return setFirst(g.id);
                  setFirst(null);
                  if (chosen !== g.id) setError(await act({ type: "merge", round: view.round, a: chosen, b: g.id }));
                }}
              >
                {g.text}
              </Button>
            ))}
          </div>
          {error && <p role="alert" className="font-bold text-[#a32c18]">{error}</p>}
        </section>
      )}
    </div>
  );
}

function Answer({ view, act }: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-1 flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(await act({ type: "answer", round: view.round, text }));
        setBusy(false);
      }}
    >
      <p className="text-2xl leading-snug font-bold text-balance">{view.prompt}</p>
      <label htmlFor="odpowiedz" className="text-lg font-bold">
        Co wpisze reszta?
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
      <p className="min-h-7 font-bold text-[#a32c18]" role="status">{error}</p>
      <Button type="submit" disabled={busy || !text.trim()} className="text-xl">
        Odpowiadam
      </Button>
    </form>
  );
}
