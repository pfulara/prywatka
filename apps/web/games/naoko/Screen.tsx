import { formatNumber, type NaokoScreenView } from "@imprezownia/shared";
import { ResultList } from "@/components/ResultList";
import type { ScreenGameProps } from "../types";

export function NaokoScreen({ view, state, left }: ScreenGameProps<NaokoScreenView>) {
  const header = (
    <div className="flex items-center justify-between text-xl font-bold text-musztarda">
      <span>Na oko</span>
      <span>
        Pytanie {view.round + 1} z {view.rounds}
      </span>
    </div>
  );
  if (view.answer === null)
    return (
      <div className="flex h-full flex-col">
        {header}
        <div className="flex flex-1 items-center gap-8">
          <h2 className="flex-1 font-display text-[3.4rem] leading-[1.08] text-balance">{view.question}</h2>
          <div
            className={`grid size-28 shrink-0 place-items-center rounded-full border-8 font-display text-5xl tabular-nums ${left < 5000 ? "border-pomidor" : "border-musztarda"}`}
          >
            {Math.ceil(left / 1000)}
          </div>
        </div>
        <p className="text-2xl font-bold">
          Strzelajcie na telefonach{view.unit === "rok" ? ". Szukamy roku." : view.unit ? `. Jednostka: ${view.unit}` : "."}
        </p>
      </div>
    );

  return (
    <div className="flex h-full flex-col gap-3">
      {header}
      <p className="text-[1.4rem] leading-tight font-bold text-balance">{view.question}</p>
      <p className="animate-rise font-display text-6xl leading-none text-musztarda">
        {formatNumber(view.answer)} {view.unit !== "rok" && <span className="text-4xl">{view.unit}</span>}
      </p>
      {view.guesses.length ? (
        <div className="mt-auto">
          <ResultList
            rows={view.guesses.map((g) => ({ ...g, value: formatNumber(g.guess) }))}
            players={state.players}
          />
        </div>
      ) : (
        <p className="mt-auto text-3xl font-bold">Nikt nie strzelał. Oko odpoczywa.</p>
      )}
    </div>
  );
}
