import type { MelodiaScreenView } from "@imprezownia/shared";
import { useClip } from "@/lib/clip";
import { Category } from "@/components/ui";
import { AnswerGrid } from "../quiz/Screen";
import type { ScreenGameProps } from "../types";

export function MelodiaScreen({ view, state, left, volume }: ScreenGameProps<MelodiaScreenView>) {
  const { playing, blocked, failed } = useClip(view.clip, view.phase, volume, !!state.pausedAt);
  const sound = blocked
    ? "Kliknij ten ekran, żeby włączyć dźwięk"
    : failed
      ? "Nie udało się wczytać piosenki. Sprawdź internet i kliknij „Pomiń”"
      : volume === 0
        ? "Dźwięk jest wyciszony. Pogłośnij suwakiem"
        : null;

  if (view.phase === "vote")
    return (
      <div className="flex h-full flex-col gap-4">
        <div className="flex items-center justify-between gap-6">
          <h2 className="font-display text-[2.6rem] leading-none">{view.round ? "Zmiana płyty!" : "Co puszczamy?"}</h2>
          <Clock left={left} />
        </div>
        <ul className="grid flex-1 auto-rows-fr grid-cols-2 gap-2">
          {view.categories.map((c, i) => (
            <li
              key={c}
              className={`flex items-center justify-between rounded-2xl px-5 text-xl font-bold transition ${view.votes[i] ? "bg-musztarda text-braz" : "bg-krem/10"}`}
            >
              {c}
              {!!view.votes[i] && <span className="font-display text-2xl">{view.votes[i]}</span>}
            </li>
          ))}
        </ul>
        <p className="text-xl font-bold">{sound ?? "Głosujcie na telefonach."}</p>
      </div>
    );

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between text-xl font-bold text-musztarda">
        <Category name={view.category} />
        <span>
          Piosenka {view.round + 1} z {view.rounds}
        </span>
      </div>
      <div className="flex flex-1 items-center gap-8">
        <Record spinning={playing} small={view.phase === "reveal"} />
        <h2 className={`flex-1 font-display leading-[1.08] text-balance ${view.phase === "reveal" ? "text-[1.8rem]" : "text-[2.9rem]"}`}>
          {sound ? (
            <span role="alert" className="text-3xl">{sound}</span>
          ) : view.phase === "ready" ? (
            "Cisza przy stole…"
          ) : view.phase === "reveal" ? (
            view.answers[view.correct!]
          ) : (
            "Co to za nuta?"
          )}
        </h2>
        {view.phase === "question" && <Clock left={left} />}
      </div>
      {view.answers.length > 0 && <AnswerGrid view={view} players={state.players} picksBelow />}
    </div>
  );
}

function Clock({ left }: { left: number }) {
  return (
    <div
      className={`grid size-20 shrink-0 place-items-center rounded-full border-7 font-display text-4xl tabular-nums ${left < 5000 ? "border-pomidor" : "border-musztarda"}`}
    >
      {Math.ceil(left / 1000)}
    </div>
  );
}

function Record({ spinning, small }: { spinning: boolean; small: boolean }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={`shrink-0 ${small ? "w-18" : "w-24"} ${spinning ? "animate-[spin_1.8s_linear_infinite]" : ""}`}>
      <circle cx="50" cy="50" r="49" className="fill-noc" />
      {[42, 35, 28].map((r) => (
        <circle key={r} cx="50" cy="50" r={r} fill="none" strokeWidth="1" className="stroke-krem/25" />
      ))}
      <path d="M50 8a42 42 0 0 1 30 12L64 36a20 20 0 0 0-14-6z" className="fill-krem/15" />
      <circle cx="50" cy="50" r="18" className="fill-pomidor" />
      <path d="M50 32a18 18 0 0 1 18 18H50z" className="fill-musztarda" />
      <circle cx="50" cy="50" r="3" className="fill-krem" />
    </svg>
  );
}
