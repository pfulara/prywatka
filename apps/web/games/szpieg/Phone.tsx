"use client";
import { PLACE_MAX, type SzpiegPlayerView } from "@imprezownia/shared";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { GuessForm } from "@/components/GuessForm";
import { Button, ConfirmButton } from "@/components/ui";
import type { PhoneGameProps } from "../types";

type Props = PhoneGameProps<SzpiegPlayerView>;

export function SzpiegPhone({ view, state, act }: Props) {
  const [error, setError] = useState<string | null>(null);
  const request = (type: string, extra = {}) => act({ type, round: view.round, ...extra });
  const send = async (type: string, extra = {}) => setError(await request(type, extra));
  const isHost = state.players.some((p) => p.id === state.me && p.isHost);
  const name = (id: string | undefined) => state.players.find((p) => p.id === id)?.name ?? "?";
  const placeGuess = view.claim?.target === "place";

  return (
    <div className="flex flex-1 flex-col gap-5">
      {view.phase === "question" && (
        <>
          <div role="status">
            <p className="text-lg font-bold">
              {view.askedId === state.me ? "Teraz Ty odpowiadasz:" : `Odpowiada ${name(view.askedId)}:`}
            </p>
            <p className="font-display text-2xl leading-tight text-balance">{view.question}</p>
          </div>
          {/* Nowa runda to nowa, zakryta kartka. */}
          <Card key={view.round} place={view.place} onClaim={() => send("claim")} />
        </>
      )}
      {view.phase === "claim" && view.claim?.playerId !== state.me && (
        <div className="flex flex-1 flex-col justify-center gap-3" role="status">
          <p className="font-display text-4xl leading-tight text-balance text-pomidor">
            {placeGuess
              ? `${name(view.claim?.playerId)}: to ja jestem szpiegiem!`
              : `${name(view.claim?.playerId)} wie, kto jest szpiegiem`}
          </p>
          <p className="text-xl">Zaraz odsłonimy karty.</p>
        </div>
      )}
      {view.phase === "claim" && view.claim?.playerId === state.me && (
        <div className="flex flex-1 flex-col justify-center gap-3">
          {placeGuess ? (
            <GuessForm
              label="Co to za miejsce? Masz jedną próbę."
              max={PLACE_MAX}
              submit="To tutaj"
              send={(text) => request("place", { text })}
            />
          ) : (
            <Suspects state={state} onPick={(playerId) => send("accuse", { playerId })} />
          )}
        </div>
      )}
      {view.truth && (
        <div className="flex flex-1 flex-col justify-center gap-3 text-xl" role="status">
          <p>
            Szpieg: <b className="font-display text-3xl text-pomidor">{name(view.truth.spyId)}</b>
          </p>
          <p>
            Miejsce: <b className="font-display text-3xl text-morski">{view.truth.place}</b>
          </p>
          {view.phase === "result" && view.delta && view.claim && (
            <p className="font-bold">
              {name(view.claim.playerId)}: {view.delta > 0 ? "+1 punkt" : "−1 punkt"}
            </p>
          )}
          <p>Twoje punkty: {view.myTotal}</p>
        </div>
      )}

      {isHost && (
        <div className="flex flex-col gap-4">
          {view.phase === "question" && (
            <Button tone="morski" className="text-xl" onClick={() => send("next", { turn: view.turn })}>
              Dalej
            </Button>
          )}
          {view.phase === "claim" && (
            <Button tone="cichy" onClick={() => send("cancel")}>
              Pomyłka, wracamy do pytań
            </Button>
          )}
          {view.phase === "result" && (
            <>
              {view.delta === -1 && view.claim?.text && (
                <Button tone="cichy" onClick={() => send("accept")}>
                  „{view.claim.text}” to to samo, zalicz
                </Button>
              )}
              <Button tone="morski" className="text-xl" onClick={() => send("again")}>
                Nowa runda
              </Button>
              <Button tone="cichy" onClick={() => send("finish")}>
                Koniec, pokaż wyniki
              </Button>
            </>
          )}
        </div>
      )}
      {error && <p role="alert" className="text-center font-bold text-[#a32c18]">{error}</p>}
    </div>
  );
}

/** Najpierw zaznaczenie, potem zatwierdzenie: próba jest tylko jedna. */
function Suspects({ state, onPick }: { state: Props["state"]; onPick: (id: string) => void }) {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <>
      <p className="font-display text-3xl leading-tight text-pomidor">Kto jest szpiegiem?</p>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Podejrzani">
        {state.players
          .filter((p) => p.id !== state.me)
          .map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={chosen === p.id}
              onClick={() => setChosen(p.id)}
              className={`flex min-h-13 items-center gap-2 rounded-2xl border-3 border-braz px-2 py-1 text-left text-lg font-bold ${chosen === p.id ? "bg-musztarda" : "bg-papier"}`}
            >
              <Avatar id={p.avatar} className="w-9 shrink-0" />
              <span className="min-w-0 truncate">{p.name}</span>
            </button>
          ))}
      </div>
      <Button className="text-xl" disabled={!chosen} onClick={() => chosen && onPick(chosen)}>
        To szpieg
      </Button>
    </>
  );
}

/** Zakryta domyślnie: telefon leżący na stole ani treść przycisku nie mogą zdradzić roli. */
function Card({ place, onClaim }: { place: string | null; onClaim: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-1 flex-col justify-center gap-4">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`flex min-h-36 flex-col items-center justify-center gap-2 rounded-3xl border-3 border-braz p-4 text-center ${open ? "bg-papier" : "bg-musztarda"}`}
      >
        {open ? (
          <>
            <span className="text-base font-medium">{place ? "Miejsce" : "Nie znasz miejsca. Udawaj!"}</span>
            <span className={`font-display text-4xl leading-tight ${place ? "text-morski" : "text-pomidor"}`}>
              {place ?? "Szpieg"}
            </span>
            <span className="text-base font-medium">Dotknij, żeby zakryć</span>
          </>
        ) : (
          <>
            <span className="font-display text-3xl">Twoja kartka</span>
            <span className="text-base font-medium">Dotknij, żeby podejrzeć</span>
          </>
        )}
      </button>
      {open && (
        <ConfirmButton confirmText="Na pewno?" onConfirm={onClaim}>
          {place ? "Wiem, kto jest szpiegiem" : "Znam miejsce"}
        </ConfirmButton>
      )}
    </div>
  );
}
