import { formatResult, REFLEKS, type RefleksScreenView } from "@imprezownia/shared";
import { ResultList } from "@/components/ResultList";
import type { ScreenGameProps } from "../types";

export function RefleksScreen({ view, state, left }: ScreenGameProps<RefleksScreenView>) {
  const { name, rule } = REFLEKS[view.event];
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between text-xl font-bold text-musztarda">
        <span>Refleks</span>
        <span>
          Konkurencja {view.round + 1} z {view.rounds}
        </span>
      </div>
      {view.phase === "reveal" ? (
        <>
          <h2 className="font-display text-5xl leading-none">{name}</h2>
          <div className="mt-auto">
            {view.rows.length ? (
              <ResultList
                rows={view.rows.map((r) => ({ ...r, value: formatResult(view.event, r.value) }))}
                players={state.players}
              />
            ) : (
              <p className="text-3xl font-bold">Nikt nie skończył. Palce odpoczywają.</p>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-1 items-center gap-8">
          <div className="flex-1">
            <h2 className="font-display text-7xl leading-none text-balance">{name}</h2>
            <p className="mt-6 text-3xl leading-snug font-bold text-balance">
              {view.phase === "ready" ? rule : "Teraz! Patrzcie na telefony."}
            </p>
          </div>
          {view.phase === "ready" && (
            <div className="grid size-28 shrink-0 place-items-center rounded-full border-8 border-musztarda font-display text-5xl tabular-nums">
              {Math.ceil(left / 1000)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
