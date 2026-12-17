import type { KalamburyScreenView } from "@imprezownia/shared";
import { Avatar } from "@/components/Avatar";
import type { ScreenGameProps } from "../types";
import { Drawing } from "./Drawing";

export function KalamburyScreen({ view, state, left }: ScreenGameProps<KalamburyScreenView>) {
  const player = (id: string | null) => state.players.find((p) => p.id === id);
  const drawer = player(view.drawerId);
  const guesser = player(view.guesserId);
  return (
    <div className="flex h-full items-center gap-10">
      <div className="aspect-square h-full shrink-0 overflow-hidden rounded-3xl bg-papier">
        <Drawing strokes={view.strokes} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <p className="text-xl font-bold text-musztarda">
          Rysunek {view.round + 1} z {view.rounds}
        </p>
        {view.phase === "draw" ? (
          <>
            <h2 className="font-display text-5xl leading-tight">Co to jest?</h2>
            <p className="flex items-center gap-3 text-2xl font-bold">
              {drawer && <Avatar id={drawer.avatar} className="w-14 shrink-0" />}
              <span className="min-w-0 break-words">Rysuje {drawer?.name}</span>
            </p>
            <div
              className={`grid size-24 place-items-center rounded-full border-8 font-display text-5xl tabular-nums ${left < 10_000 ? "border-pomidor" : "border-musztarda"}`}
            >
              {Math.ceil(left / 1000)}
            </div>
            <ul className="flex min-h-40 flex-col gap-1.5">
              {view.guesses.map((g) => {
                const who = player(g.playerId);
                return (
                  <li key={g.id} className="flex animate-rise items-center gap-2 text-xl leading-tight font-bold">
                    {who && <Avatar id={who.avatar} className="w-8 shrink-0" />}
                    <span className="min-w-0 truncate">{g.text}</span>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <>
            <h2 className="font-display text-5xl leading-tight break-words text-musztarda">{view.word}</h2>
            <p className="flex items-center gap-3 text-2xl font-bold">
              {guesser && <Avatar id={guesser.avatar} className="w-14 shrink-0" />}
              <span className="min-w-0 break-words">
                {guesser ? `Punkt dla: ${guesser.name}` : "Tym razem nikt nie zgadł."}
              </span>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
