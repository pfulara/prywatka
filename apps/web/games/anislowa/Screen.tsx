import { TEAMS, type AnislowaScreenView, type CardResult } from "@imprezownia/shared";
import { Avatar } from "@/components/Avatar";
import { TeamScore } from "@/components/Teams";
import type { ScreenGameProps } from "../types";

const CHIP: Record<CardResult, { bg: string; sign: string }> = {
  guessed: { bg: "bg-morski text-papier", sign: "+1" },
  taboo: { bg: "bg-pomidor text-papier", sign: "−1" },
  pass: { bg: "bg-krem/15", sign: "pas" },
};
const SHOWN = 15;

export function AnislowaScreen({ view, state, left }: ScreenGameProps<AnislowaScreenView>) {
  const describer = state.players.find((p) => p.id === view.describerId);
  const gained = view.log.reduce((n, x) => n + (x.result === "guessed" ? 1 : x.result === "taboo" ? -1 : 0), 0);
  const last = view.log.at(-1);
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between text-xl font-bold text-musztarda">
        <TeamScore scores={view.teamScores} active={view.team} />
        <span>
          Tura {view.round + 1} z {view.rounds}
        </span>
      </div>
      {view.phase === "recap" ? (
        <div className="flex flex-1 flex-col justify-center gap-5">
          <h2 className="font-display text-5xl">
            {TEAMS[view.team].name}: {gained > 0 ? `+${gained}` : String(gained).replace("-", "−")}
          </h2>
          <ul className="flex flex-wrap gap-2.5">
            {view.log.slice(-SHOWN).map((x, i) => (
              <li key={i} className={`rounded-xl px-3 py-1.5 text-xl font-bold ${CHIP[x.result].bg}`}>
                {x.word} <span className="opacity-80">{CHIP[x.result].sign}</span>
              </li>
            ))}
          </ul>
          {!view.log.length && <p className="text-2xl font-medium">Ani jednego hasła. To dopiero „ani słowa”!</p>}
        </div>
      ) : (
        <div className="flex flex-1 items-center gap-10">
          <div className="flex min-w-0 flex-1 flex-col gap-5">
            <p className="flex items-center gap-4 text-3xl font-bold">
              {describer && <Avatar id={describer.avatar} className="w-20 shrink-0" />}
              <span className="min-w-0 break-words">Opisuje {describer?.name}</span>
            </p>
            <h2 className="font-display text-[3.2rem] leading-[1.1] text-balance">
              {view.phase === "ready" ? `${TEAMS[view.team].name}, przygotujcie się!` : `Zgadują ${TEAMS[view.team].name}!`}
            </h2>
            <p className="min-h-10 text-2xl font-medium">
              {view.phase === "ready"
                ? "Start należy do osoby, która opisuje."
                : last && (
                    <span className={`inline-block rounded-xl px-3 py-1 font-bold ${CHIP[last.result].bg}`}>
                      {last.word} {CHIP[last.result].sign}
                    </span>
                  )}
            </p>
          </div>
          <div
            className={`grid size-44 shrink-0 place-items-center rounded-full border-[0.8rem] font-display text-7xl tabular-nums ${view.phase === "play" && left < 10_000 ? "border-pomidor" : "border-musztarda"}`}
          >
            {Math.ceil(left / 1000)}
          </div>
        </div>
      )}
    </div>
  );
}
