import { HIDDEN, LETTERS, type LiteraScreenView } from "@imprezownia/shared";
import { Avatar } from "@/components/Avatar";
import { Category } from "@/components/ui";
import type { ScreenGameProps } from "../types";

/** Długie hasła dostają mniejsze pola, żeby zostało miejsce na resztę ekranu. */
function tileSize(cells: string) {
  const longest = Math.max(...cells.split(" ").map((w) => w.length));
  if (cells.length <= 22 && longest <= 12) return "h-16 w-[3.4rem] text-4xl";
  if (cells.length <= 30 && longest <= 15) return "h-14 w-11 text-3xl";
  return "h-12 w-9 text-2xl";
}

function Phrase({ cells }: { cells: string }) {
  const size = tileSize(cells);
  const hidden = [...cells].filter((c) => c === HIDDEN).length;
  return (
    <div
      role="img"
      aria-label={hidden ? `Hasło, zakryte litery: ${hidden}` : `Hasło: ${cells}`}
      className="flex flex-wrap gap-x-7 gap-y-2"
    >
      {cells.split(" ").map((word, w) => (
        <span key={w} className="flex gap-1">
          {[...word].map((c, i) =>
            c === HIDDEN ? (
              <span key={i} className={`rounded-lg border-2 border-krem/35 bg-krem/10 ${size}`} />
            ) : LETTERS.includes(c) ? (
              <span
                key={`${i}${c}`}
                className={`grid animate-rise place-items-center rounded-lg bg-papier font-display leading-none text-braz ${size}`}
              >
                {c}
              </span>
            ) : (
              <span key={i} className="self-end font-display text-4xl">
                {c}
              </span>
            ),
          )}
        </span>
      ))}
    </div>
  );
}

export function LiteraScreen({ view, state, left }: ScreenGameProps<LiteraScreenView>) {
  const player = (id: string | null) => state.players.find((p) => p.id === id);
  const active = player(view.activeId);
  const winner = player(view.winnerId);
  const out = view.outIds.flatMap((id) => player(id)?.name ?? []);
  const who = player(view.last?.playerId ?? null)?.name;
  const last =
    view.last && who
      ? {
          hit: `${who}: jest „${view.last.text}”!`,
          miss: `${who}: nie ma „${view.last.text}”.`,
          wrong: `${who}: „${view.last.text}” to nie to. Odpada!`,
          timeout: `${who}: czas minął.`,
        }[view.last.kind]
      : "Litera albo całe hasło. Kto się odważy?";
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between text-xl font-bold text-musztarda">
        <Category name={view.category} />
        <span>
          Hasło {view.round + 1} z {view.rounds}
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-4">
        <Phrase cells={view.cells} />
        {view.misses.length > 0 && (
          <ul aria-label="Nie ma w haśle" className="flex flex-wrap gap-x-3 font-display text-2xl leading-tight text-[#f08a75]">
            {view.misses.map((c) => (
              <li key={c} className="line-through decoration-3">
                {c}
              </li>
            ))}
          </ul>
        )}
      </div>
      {view.phase === "reveal" ? (
        <div className="flex items-center gap-4 text-3xl font-bold">
          {winner && <Avatar id={winner.avatar} className="w-16 shrink-0" />}
          <p className="min-w-0 break-words">
            {winner ? `${winner.name} zgarnia ${view.pool}!` : "Nikt nie odgadł. Punkty przepadają."}
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-5">
          {active && <Avatar id={active.avatar} className="w-16 shrink-0" />}
          <div className="min-w-0 flex-1">
            <p className="truncate text-3xl font-bold">Kolej: {active?.name ?? "?"}</p>
            <p className="truncate text-xl font-medium">{last}</p>
          </div>
          <p className="shrink-0 text-center text-base leading-tight font-bold">
            W puli
            <span className="block font-display text-4xl leading-none text-musztarda tabular-nums">{view.pool}</span>
          </p>
          <div
            className={`grid size-20 shrink-0 place-items-center rounded-full border-[0.45rem] font-display text-3xl tabular-nums ${left < 10_000 ? "border-pomidor" : "border-musztarda"}`}
          >
            {Math.ceil(left / 1000)}
          </div>
        </div>
      )}
      {out.length > 0 && view.phase === "guess" && (
        <p className="truncate text-base font-medium opacity-80">Poza grą do końca hasła: {out.join(", ")}</p>
      )}
    </div>
  );
}
