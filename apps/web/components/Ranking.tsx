"use client";
import type { RoomState } from "@imprezownia/shared";
import { motion } from "motion/react";
import { Avatar } from "./Avatar";

/** Wynik gry po lewej, suma wieczoru po prawej; kolejność według rankingu wieczoru. */
export function Ranking({ state }: { state: RoomState }) {
  const rows = [...state.players].sort((a, b) => b.score - a.score);
  const gained = new Map(state.results?.map((r) => [r.playerId, r.points]));
  const two = rows.length > 6;
  const dense = rows.length > 10;
  return (
    <ol
      className={`grid gap-x-6 ${dense ? "gap-y-1" : "gap-y-2"} ${two ? "grid-flow-col grid-cols-2" : ""}`}
      style={two ? { gridTemplateRows: `repeat(${Math.ceil(rows.length / 2)}, auto)` } : undefined}
    >
      {rows.map((p, i) => {
        const place = 1 + rows.filter((x) => x.score > p.score).length;
        return (
          <motion.li
            key={p.id}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: (rows.length - i) * 0.12 }}
            className={`flex items-center gap-3 rounded-2xl px-4 ${dense ? "py-0.5" : "py-1.5"} ${place === 1 ? "bg-musztarda text-braz" : "bg-krem/10"}`}
          >
            <span className="w-10 font-display text-2xl tabular-nums">{place}.</span>
            <Avatar id={p.avatar} className={dense ? "w-8" : "w-11"} />
            <span className={`min-w-0 flex-1 truncate font-bold ${dense ? "text-xl" : "text-2xl"}`}>{p.name}</span>
            <span className="text-lg font-bold tabular-nums opacity-75">+{gained.get(p.id) ?? 0}</span>
            <span className={`w-16 text-right font-display tabular-nums ${dense ? "text-2xl" : "text-3xl"}`}>{p.score}</span>
          </motion.li>
        );
      })}
    </ol>
  );
}
