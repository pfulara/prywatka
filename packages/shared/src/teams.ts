import { z } from "zod";

export type Team = 0 | 1;
export const TEAMS = [{ name: "Ogórki" }, { name: "Pomidory" }] as const;
export const MIN_TEAM = 2;

export const teamAction = z.object({
  type: z.literal("team"),
  team: z.union([z.literal(0), z.literal(1)]),
});

type Member = { team: Team | null; connected: boolean };

export const smallerTeam = (players: Member[]): Team => {
  const size = (t: Team) => players.filter((p) => p.connected && p.team === t).length;
  return size(1) < size(0) ? 1 : 0;
};

/** Czy po dopisaniu niezdecydowanych do mniejszej drużyny w obu będzie dość osób. */
export function teamsReady(players: Member[]): boolean {
  const here = players.filter((p) => p.connected);
  const biggest = Math.max(...([0, 1] as const).map((t) => here.filter((p) => p.team === t).length));
  return here.length >= 2 * MIN_TEAM && here.length - biggest >= MIN_TEAM;
}
