import type { PublicPlayer } from "@imprezownia/shared";
import { Avatar } from "./Avatar";

interface Row {
  playerId: string;
  value: string;
  points: number;
}

/** Wyniki rundy na wspólnym ekranie. Duży stół dostaje drugą kolumnę i mniejsze wiersze. */
export function ResultList({ rows, players }: { rows: Row[]; players: PublicPlayer[] }) {
  const many = rows.length > 5;
  return (
    <ol
      className={`grid ${many ? "grid-flow-col grid-cols-2 gap-x-3 gap-y-1" : "gap-1.5"}`}
      style={many ? { gridTemplateRows: `repeat(${Math.ceil(rows.length / 2)}, auto)` } : undefined}
    >
      {rows.map((r) => {
        const who = players.find((p) => p.id === r.playerId);
        return (
          <li
            key={r.playerId}
            className={`flex min-w-0 items-center gap-3 rounded-xl px-3 font-bold ${many ? "h-[1.7rem] text-lg" : "h-11 text-xl"} ${r.points >= 1000 ? "bg-musztarda text-braz" : "bg-krem/10"}`}
          >
            {who && <Avatar id={who.avatar} className={many ? "w-6 shrink-0" : "w-9 shrink-0"} />}
            <span className="min-w-0 flex-1 truncate">{who?.name ?? "?"}</span>
            <span className="font-display tabular-nums">{r.value}</span>
            <span className="w-16 text-right tabular-nums">{r.points ? `+${r.points}` : ""}</span>
          </li>
        );
      })}
    </ol>
  );
}
