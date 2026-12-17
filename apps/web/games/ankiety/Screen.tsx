import { TEAMS, type AnkietyScreenView } from "@imprezownia/shared";
import { Avatar } from "@/components/Avatar";
import { TeamScore } from "@/components/Teams";
import type { ScreenGameProps } from "../types";

export function AnkietyScreen({ view, state, left }: ScreenGameProps<AnkietyScreenView>) {
  const player = (id: string | null | undefined) => state.players.find((p) => p.id === id);
  const name = (id: string | null | undefined) => player(id)?.name ?? "?";
  const active = player(view.activeId);
  const { last } = view;
  const status =
    view.phase === "buzz"
      ? `Pojedynek: ${name(view.pair[0])} i ${name(view.pair[1])}. Kto pierwszy?`
      : view.phase === "reveal"
        ? view.pot
          ? `${TEAMS[view.roundWinner ?? 0].name} zgarniają ${view.pot}!`
          : "Pusta pula, nikt nie zgarnia punktów"
        : view.phase === "steal"
          ? `Przejęcie! Naradźcie się, wpisuje ${active?.name ?? "?"}`
          : `Odpowiada ${active?.name ?? "?"}`;
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between text-xl font-bold text-musztarda">
        <TeamScore scores={view.teamScores} active={view.phase === "buzz" ? null : (active?.team ?? view.roundWinner)} />
        <span>
          Runda {view.round + 1} z {view.rounds}
          {view.multiplier > 1 && " · punkty ×2"}
        </span>
      </div>
      <h2 className="font-display text-[2.1rem] leading-[1.1] text-balance">{view.question}</h2>
      <div className="flex min-h-0 flex-1 items-center gap-6">
        <ol className="flex min-w-0 flex-1 flex-col gap-1.5">
          {view.board.map((a, i) => (
            <li
              key={i}
              className={`flex min-h-10 items-center gap-3 rounded-xl px-4 text-xl font-bold ${a ? (a.found ? "bg-musztarda text-braz" : "bg-krem/60 text-braz") : "bg-krem/10"}`}
            >
              <span className="w-6 font-display">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{a?.text ?? <span aria-label="zakryta">· · · · · · · ·</span>}</span>
              {a && <span className="font-display tabular-nums">{a.points}</span>}
            </li>
          ))}
        </ol>
        <div className="flex w-40 shrink-0 flex-col items-center gap-3 text-center">
          {view.phase !== "reveal" && (
            <div
              className={`grid size-20 place-items-center rounded-full border-7 font-display text-4xl tabular-nums ${left < 6000 ? "border-pomidor" : "border-musztarda"}`}
            >
              {Math.ceil(left / 1000)}
            </div>
          )}
          <p className="text-lg leading-tight font-bold">
            Pula
            <span className="block font-display text-4xl text-musztarda">{view.pot}</span>
          </p>
          <p aria-label={`Pudła: ${view.misses}`} className="h-12 font-display text-5xl leading-none tracking-wider text-pomidor">
            {"✕".repeat(view.misses)}
          </p>
        </div>
      </div>
      <div className="flex min-h-12 items-center gap-4 text-2xl font-bold">
        {active && <Avatar id={active.avatar} className="w-11 shrink-0" />}
        <span className="min-w-0 flex-1 leading-tight">{status}</span>
        {last && (
          <span
            key={`${view.step}-${last.text}`}
            className={`max-w-[45%] animate-rise rounded-xl px-3 py-1 text-xl leading-tight break-words ${last.result === "hit" ? "bg-morski text-papier" : last.result === "miss" ? "bg-pomidor text-papier" : "bg-krem/20"}`}
          >
            {last.text ? `„${last.text}”` : "Cisza…"} {last.result === "hit" ? "jest!" : last.result === "miss" ? "pudło" : "już było"}
          </span>
        )}
      </div>
    </div>
  );
}
