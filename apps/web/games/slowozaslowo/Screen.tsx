import { TEAMS, type Clue, type SlowozaslowoScreenView } from "@imprezownia/shared";
import { Avatar } from "@/components/Avatar";
import { TEAM_BG, TeamScore } from "@/components/Teams";
import type { ScreenGameProps } from "../types";

function Clues({ clues }: { clues: Clue[] }) {
  return (
    <ol aria-label="Podpowiedzi" className="flex flex-wrap gap-2">
      {clues.map((c, i) => (
        <li key={i} className={`animate-rise rounded-xl px-3 py-1 text-xl font-bold text-papier ${TEAM_BG[c.team]}`}>
          {c.text}
        </li>
      ))}
    </ol>
  );
}

export function SlowozaslowoScreen({ view, state, left }: ScreenGameProps<SlowozaslowoScreenView>) {
  const giver = state.players.find((p) => p.id === view.pair[view.team]);
  const team = TEAMS[view.team].name;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between text-xl font-bold text-musztarda">
        <TeamScore scores={view.teamScores} active={view.phase === "reveal" ? view.winner : view.team} />
        <span>
          Hasło {view.round + 1} z {view.rounds}
        </span>
      </div>
      {view.phase === "reveal" ? (
        <div className="flex flex-1 flex-col justify-center gap-5">
          <p className="text-2xl font-medium">Hasło to:</p>
          <h2 className="font-display text-6xl leading-none break-words text-musztarda">{view.word}</h2>
          <p className="text-3xl font-bold">
            {view.winner === null ? "Nikt nie zgadł, punkt przepada." : `Punkt dla drużyny ${TEAMS[view.winner].name}!`}
          </p>
          <Clues clues={view.clues} />
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-center gap-5">
          <div className="flex items-center gap-8">
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <p className="flex items-center gap-4 text-2xl font-bold">
                {giver && <Avatar id={giver.avatar} className="w-14 shrink-0" />}
                <span className="min-w-0 break-words">
                  {view.phase === "ready" ? "Zaczyna" : "Podpowiada"} {giver?.name ?? "?"}
                </span>
              </p>
              <h2 className="font-display text-5xl leading-[1.1] text-balance">
                {view.phase === "ready" ? `${team}, przygotujcie się!` : `Zgadują ${team}!`}
              </h2>
            </div>
            <div
              className={`grid size-32 shrink-0 place-items-center rounded-full border-[0.6rem] font-display text-5xl tabular-nums ${view.phase === "play" && left < 10_000 ? "border-pomidor" : "border-musztarda"}`}
            >
              {Math.ceil(left / 1000)}
            </div>
          </div>
          {view.clues.length ? (
            <Clues clues={view.clues} />
          ) : (
            <p className="text-2xl font-medium">Jedno słowo podpowiedzi, potem zgadujecie na głos.</p>
          )}
        </div>
      )}
    </div>
  );
}
