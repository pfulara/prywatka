import type { Team } from "@imprezownia/shared";
import { shuffle } from "./pick";
import type { GameCtx } from "./types";

export const other = (team: Team): Team => (team === 0 ? 1 : 0);

/**
 * Składy drużyn na czas jednej gry. Każda drużyna ma kolejkę, więc wszyscy
 * dochodzą do głosu po równo, także gdy ktoś wyjdzie albo dojdzie.
 */
export class Squads {
  private queues: [string[], string[]] = [[], []];
  private here = new Set<string>();
  private teams = new Map<string, Team>();

  constructor(ctx: GameCtx) {
    this.update({ ...ctx, players: shuffle(ctx.players, ctx.random) });
  }

  update(ctx: GameCtx) {
    this.here = new Set(ctx.players.filter((p) => p.connected).map((p) => p.id));
    this.teams = new Map(ctx.players.map((p) => [p.id, p.team ?? 0]));
    for (const team of [0, 1] as const) {
      const ids = ctx.players.filter((p) => this.teams.get(p.id) === team).map((p) => p.id);
      const kept = this.queues[team].filter((id) => ids.includes(id));
      this.queues[team] = [...kept, ...ids.filter((id) => !kept.includes(id))];
    }
  }

  teamOf = (id: string): Team | undefined => this.teams.get(id);
  isHere = (id: string | null) => id !== null && this.here.has(id);
  size = (team: Team) => this.queues[team].filter((id) => this.here.has(id)).length;

  /** Następna obecna osoba z drużyny; trafia na koniec kolejki. */
  next(team: Team): string | null {
    const queue = this.queues[team];
    const id = queue.find((x) => this.here.has(x));
    if (!id) return null;
    this.queues[team] = [...queue.filter((x) => x !== id), id];
    return id;
  }

  /** Wynik drużyny należy do każdej osoby, która w niej gra. */
  scores = (points: [number, number]) =>
    new Map([...this.teams].map(([id, team]) => [id, points[team]]));
}
