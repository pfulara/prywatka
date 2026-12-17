"use client";
import { GAMES, TEAMS, type ScreenState } from "@imprezownia/shared";
import { motion } from "motion/react";
import { Avatar } from "./Avatar";
import { TEAM_BG } from "./Teams";

const formatRaw = (n: number) => n.toLocaleString("pl-PL").replace("-", "−");

/** Wynik właśnie skończonej gry, w jej własnych punktach. Suma wieczoru ma osobną planszę. */
export function GameResults({ state }: { state: ScreenState }) {
  if (!state.gameId || !state.results) return null;
  if (GAMES[state.gameId].teams) return <TeamResults state={state} />;
  const rows = state.results.flatMap((r) => {
    const player = state.players.find((p) => p.id === r.playerId);
    return player ? [{ ...r, player }] : [];
  });
  const two = rows.length > 6;
  const dense = rows.length > 10;
  return (
    <ol
      className={`grid gap-x-6 ${dense ? "gap-y-1" : "gap-y-2"} ${two ? "grid-flow-col grid-cols-2" : ""}`}
      style={two ? { gridTemplateRows: `repeat(${Math.ceil(rows.length / 2)}, auto)` } : undefined}
    >
      {rows.map((r, i) => (
        <motion.li
          key={r.playerId}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: (rows.length - i) * 0.12 }}
          className={`flex items-center gap-3 rounded-2xl px-4 ${dense ? "py-0.5" : "py-1.5"} ${r.place === 1 && r.raw > 0 ? "bg-musztarda text-braz" : "bg-krem/10"}`}
        >
          <span className="w-10 font-display text-2xl tabular-nums">{r.place}.</span>
          <Avatar id={r.player.avatar} className={dense ? "w-8" : "w-11"} />
          <span className={`min-w-0 flex-1 truncate font-bold ${dense ? "text-xl" : "text-2xl"}`}>{r.player.name}</span>
          <span className={`font-display tabular-nums ${dense ? "text-2xl" : "text-3xl"}`}>{formatRaw(r.raw)}</span>
        </motion.li>
      ))}
    </ol>
  );
}

function TeamResults({ state }: { state: ScreenState }) {
  const teams = TEAMS.map((t, i) => {
    const members = state.players.filter((p) => p.team === i);
    const row = state.results!.find((r) => members.some((p) => p.id === r.playerId));
    return { name: t.name, bg: TEAM_BG[i], members, raw: row?.raw ?? 0 };
  });
  const top = Math.max(...teams.map((t) => t.raw));
  const tie = teams.every((t) => t.raw === top);
  return (
    <div className="grid grid-cols-2 gap-5">
      {teams.map((t) => (
        <section
          key={t.name}
          className={`min-w-0 animate-rise rounded-3xl p-5 text-papier ${t.bg} ${tie || t.raw === top ? "" : "opacity-60"}`}
        >
          <h2 className="font-display text-3xl">{t.name}</h2>
          <p className="font-display text-7xl leading-tight tabular-nums">{formatRaw(t.raw)}</p>
          <p className="text-xl font-bold">{tie ? "Remis" : t.raw === top ? "Wygrana!" : "Może następnym razem"}</p>
          <p className="mt-2 text-lg leading-snug font-medium break-words">{t.members.map((p) => p.name).join(", ")}</p>
        </section>
      ))}
    </div>
  );
}
