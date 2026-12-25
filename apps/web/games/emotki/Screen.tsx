import type { EmotkiScreenView } from "@imprezownia/shared";
import { Avatar } from "@/components/Avatar";
import { Category } from "@/components/ui";
import type { ScreenGameProps } from "../types";

export function EmotkiScreen({ view, state, left }: ScreenGameProps<EmotkiScreenView>) {
  const solved = view.answeredIds.length;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between text-xl font-bold text-musztarda">
        <Category name={view.category} />
        <span>
          Zagadka {view.round + 1} z {view.rounds}
        </span>
      </div>
      <div className="flex flex-1 items-center justify-center gap-8">
        <p className="flex-1 text-center text-[6.3rem] leading-tight whitespace-nowrap">{view.emoji}</p>
        {view.answer === null && (
          <div
            className={`grid size-24 shrink-0 place-items-center rounded-full border-8 font-display text-4xl tabular-nums ${view.phase === "hint" && left < 5000 ? "border-pomidor" : "border-musztarda"}`}
          >
            {Math.ceil(left / 1000)}
          </div>
        )}
      </div>
      <div className="flex min-h-32 flex-col justify-end gap-3">
        {view.answer !== null ? (
          <>
            <h2 className="animate-rise font-display text-[2.8rem] leading-[1.08] text-balance text-musztarda">{view.answer}</h2>
            <div className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-1 text-xl font-bold">
              {view.picks.length
                ? view.picks.map((p) => {
                    const who = state.players.find((x) => x.id === p.playerId);
                    return (
                      who && (
                        <span key={p.playerId} className="flex items-center gap-1.5 tabular-nums">
                          <Avatar id={who.avatar} className="w-8" />+{p.points}
                        </span>
                      )
                    );
                  })
                : "Nikt nie trafił. Emotki górą!"}
            </div>
          </>
        ) : (
          <>
            {view.hint && <Hint text={view.hint} className="animate-rise text-[2.1rem]" />}
            <p className="text-2xl font-bold">
              {view.hint ? "" : "Podpowiedź, gdy skończy się czas. "}
              {solved ? `Trafione: ${solved} z ${state.players.length}.` : view.hint ? "Jeszcze nikt nie trafił." : ""}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/** Słowa nie łamią się w środku, więc kreski da się policzyć. */
export function Hint({ text, className = "" }: { text: string; className?: string }) {
  return (
    <p aria-label={`Podpowiedź: ${text}`} className={`flex flex-wrap gap-x-[0.9em] leading-tight font-bold tracking-[0.18em] ${className}`}>
      {text.split(" ").map((word, i) => (
        <span key={i} className="whitespace-nowrap">
          {word}
        </span>
      ))}
    </p>
  );
}
