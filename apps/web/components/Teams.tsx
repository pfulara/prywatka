import { TEAMS, teamsReady, type Control, type PublicPlayer, type ScreenState, type Team } from "@imprezownia/shared";
import { useState } from "react";
import { Avatar } from "./Avatar";
import { Button } from "./ui";

export const TEAM_BG = ["bg-oliwka", "bg-pomidor"] as const;

/** Wybór drużyny na telefonie. */
export function TeamPicker({
  players,
  me,
  act,
}: {
  players: PublicPlayer[];
  me: string;
  act: (a: unknown) => Promise<string | null>;
}) {
  const [error, setError] = useState<string | null>(null);
  const mine = players.find((p) => p.id === me)?.team;
  return (
    <div className="flex flex-1 flex-col gap-4">
      <p className="font-display text-3xl leading-tight">Z kim grasz?</p>
      {TEAMS.map((t, i) => (
        <button
          key={t.name}
          type="button"
          aria-pressed={mine === i}
          onClick={async () => setError(await act({ type: "team", team: i }))}
          className={`min-h-32 flex-1 rounded-3xl p-4 text-left text-papier ${TEAM_BG[i]} ${mine === i ? "ring-5 ring-braz" : mine == null ? "" : "opacity-60"}`}
        >
          <span className="block font-display text-3xl">
            {t.name}
            {mine === i && <span className="ml-2 font-sans text-lg font-bold">to Ty!</span>}
          </span>
          <span className="mt-1 block text-lg leading-snug font-bold break-words">
            {players.filter((p) => p.team === i).map((p) => p.name).join(", ") || "Na razie pusto"}
          </span>
        </button>
      ))}
      {error && <p role="alert" className="text-center font-bold text-[#a32c18]">{error}</p>}
    </div>
  );
}

/** Przyciski gospodarza: na telefonie i na ekranie. */
export function TeamControls({ players, run, dark }: { players: PublicPlayer[]; run: (c: Control) => void; dark?: boolean }) {
  const ready = teamsReady(players);
  return (
    <div className="flex flex-col gap-4">
      <Button tone={dark ? "musztarda" : "morski"} onClick={() => run({ type: "shuffle-teams" })}>
        Losuj drużyny
      </Button>
      <Button disabled={!ready} onClick={() => run({ type: "begin" })}>
        Zaczynamy
      </Button>
      {!ready && <p className="text-center text-base leading-snug font-medium">W każdej drużynie muszą być co najmniej 2 osoby.</p>}
      <Button tone={dark ? "ciemny" : "cichy"} onClick={() => run({ type: "lobby" })}>
        Do poczekalni
      </Button>
    </div>
  );
}

export function TeamsScreen({ state }: { state: ScreenState }) {
  const undecided = state.players.filter((p) => p.connected && p.team === null).length;
  return (
    <div className="flex h-full flex-col gap-4">
      <h1 className="font-display text-5xl text-musztarda">Wybierzcie drużyny</h1>
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-5">
        {TEAMS.map((t, i) => {
          const members = state.players.filter((p) => p.team === i);
          const many = members.length > 5;
          return (
            <section key={t.name} className={`min-w-0 rounded-3xl p-4 text-papier ${TEAM_BG[i]}`}>
              <h2 className="font-display text-3xl">
                {t.name} <span className="text-2xl opacity-80">{members.length || ""}</span>
              </h2>
              <ul className={`mt-2 grid gap-x-3 gap-y-1 ${many ? "grid-cols-2" : ""}`}>
                {members.map((p) => (
                  <li key={p.id} className="flex min-w-0 items-center gap-2 text-lg leading-tight font-bold">
                    <Avatar id={p.avatar} className={`shrink-0 ${many ? "w-6" : "w-9"}`} />
                    <span className="truncate">{p.name}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <p className="text-xl font-medium">
        {undecided ? `Bez drużyny: ${undecided}. Dołączą do mniejszej.` : "Wszyscy wybrali. Można zaczynać!"}
      </p>
    </div>
  );
}

/** Wynik drużyn u góry ekranu w trakcie gry. */
export function TeamScore({ scores, active }: { scores: [number, number]; active?: Team | null }) {
  return (
    <span className="flex gap-2">
      {TEAMS.map((t, i) => (
        <span
          key={t.name}
          className={`flex items-center gap-2 rounded-xl px-3 py-1 text-lg text-papier ${TEAM_BG[i]} ${active === i ? "ring-3 ring-krem" : ""}`}
        >
          {t.name} <span className="font-display text-xl tabular-nums">{scores[i]}</span>
        </span>
      ))}
    </span>
  );
}
