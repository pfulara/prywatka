"use client";
import { GUESS_MAX, plural, type KalamburyPlayerView } from "@imprezownia/shared";
import { useRef, useState } from "react";
import { GuessForm } from "@/components/GuessForm";
import { Button, ConfirmButton } from "@/components/ui";
import type { PhoneGameProps } from "../types";
import { Drawing, PENS } from "./Drawing";
import { useSketch } from "./useSketch";

type Props = PhoneGameProps<KalamburyPlayerView>;

export function KalamburyPhone(props: Props) {
  const { view, state, act } = props;
  const name = (id: string | null) => state.players.find((p) => p.id === id)?.name;
  if (view.phase === "draw" && view.strokes) return <Sketchpad key={view.round} {...props} />;
  if (view.phase === "draw")
    return (
      <div key={view.round} className="flex flex-1 flex-col gap-4">
        <p className="font-display text-5xl leading-none text-pomidor">Zgaduj!</p>
        <p className="text-xl">
          Rysuje <b>{name(view.drawerId) ?? "ktoś"}</b>. Patrz na telewizor i pisz, co to jest.
        </p>
        <GuessForm
          label="Co to jest?"
          max={GUESS_MAX}
          submit="Zgaduję"
          miss={view.miss}
          send={(text) => act({ type: "guess", round: view.round, text })}
        />
      </div>
    );
  const mine = view.guesserId === state.me;
  return (
    <div className="flex flex-1 flex-col justify-center gap-3" role="status">
      <p className={`font-display text-5xl leading-none ${mine ? "text-morski" : "text-pomidor"}`}>
        {mine ? "Masz punkt!" : view.guesserId ? `Punkt dla: ${name(view.guesserId) ?? "?"}` : "Nikt nie zgadł"}
      </p>
      <p className="text-xl">
        Hasło: <b>{view.word}</b>
      </p>
      <p className="text-lg">Razem: {plural(view.myTotal, "punkt", "punkty", "punktów")}</p>
    </div>
  );
}

function Sketchpad({ view, act }: Props) {
  const sketch = useSketch(view.round, view.strokes!, act);
  const [pen, setPen] = useState(0);
  const finger = useRef<number | null>(null);

  const at = (e: React.PointerEvent): [number, number] => {
    const box = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
  };
  const lift = (e: React.PointerEvent) => {
    if (finger.current === e.pointerId) finger.current = null;
  };

  return (
    <div className="flex flex-1 flex-col gap-3">
      <p className="text-center text-lg leading-tight font-bold">
        Narysuj: <span className="font-display text-2xl text-pomidor">{view.word}</span>
      </p>
      <div
        data-testid="kartka"
        className="aspect-square w-full touch-none overflow-hidden rounded-2xl border-3 border-braz bg-papier select-none"
        onPointerDown={(e) => {
          // Druga dłoń oparta o ekran nie może psuć kreski.
          if (finger.current !== null) return;
          finger.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          sketch.begin(...at(e), pen);
        }}
        onPointerMove={(e) => finger.current === e.pointerId && sketch.extend(...at(e))}
        onPointerUp={lift}
        onPointerCancel={lift}
      >
        <Drawing strokes={sketch.strokes} />
      </div>
      <div className="flex items-center justify-between px-2">
        {PENS.map((p, i) => (
          <button
            key={p.name}
            type="button"
            aria-label={`Kolor ${p.name}`}
            aria-pressed={pen === i}
            onClick={() => setPen(i)}
            style={{ background: p.color }}
            className={`size-9 shrink-0 rounded-full border-3 border-papier ${pen === i ? "ring-3 ring-braz" : ""}`}
          />
        ))}
      </div>
      <div className="flex gap-3">
        <Button
          tone="cichy"
          className="flex-1 py-2!"
          disabled={!sketch.strokes.length}
          onClick={() => sketch.keep(sketch.strokes.length - 1)}
        >
          Cofnij
        </Button>
        <ConfirmButton
          tone="cichy"
          className="flex-1 py-2!"
          confirmText="Na pewno?"
          disabled={!sketch.strokes.length}
          onConfirm={() => sketch.keep(0)}
        >
          Czyść
        </ConfirmButton>
      </div>
      <p className="min-h-14 text-lg leading-snug break-words" role="status">
        <b>Strzały:</b> {view.guesses.map((g) => g.text).reverse().join(", ") || "na razie cisza."}
      </p>
    </div>
  );
}
