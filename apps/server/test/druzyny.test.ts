import { AVATAR_IDS, teamsReady, type Team } from "@imprezownia/shared";
import { afterEach, describe, expect, it } from "vitest";
import { Room } from "../src/rooms/Room";

const rooms: Room[] = [];
afterEach(() => rooms.splice(0).forEach((r) => r.dispose()));

function table(count: number) {
  const room = new Room("TEST", () => {});
  rooms.push(room);
  const ids = Array.from({ length: count }, (_, i) => {
    const r = room.join(`Gracz ${i}`, AVATAR_IDS[i]!);
    if ("error" in r) throw new Error(r.error);
    return r.player.id;
  });
  const teams = () => room.screenState().players.map((p) => p.team);
  const pick = (i: number, team: number) => room.action(ids[i]!, { type: "team", team });
  return { room, ids, teams, pick };
}

describe("drużyny", () => {
  it("wybór własny, a niezdecydowani do mniejszej", () => {
    const { room, teams, pick } = table(5);
    expect(room.control({ type: "begin" })).toBe("not-allowed");
    expect(room.control({ type: "start", gameId: "anislowa" })).toBeNull();
    expect(room.screenState().phase).toBe("teams");
    pick(0, 0);
    pick(1, 0);
    pick(1, 1);
    expect(pick(2, 7)).toBe("not-allowed");
    pick(2, 1);
    expect(teams()).toEqual([0, 1, 1, null, null]);
    expect(room.control({ type: "begin" })).toBeNull();
    expect(teams().filter((t) => t === null)).toHaveLength(0);
    expect(Math.abs(teams().filter((t) => t === 0).length - 2.5)).toBe(0.5);
    expect(room.screenState().phase).toBe("intro");
  });

  it("nie zaczyna z pustą drużyną", () => {
    const { room, pick } = table(4);
    room.control({ type: "start", gameId: "slowozaslowo" });
    for (const i of [0, 1, 2]) pick(i, 0);
    expect(room.control({ type: "begin" })).toBe("not-allowed");
    pick(2, 1);
    expect(room.control({ type: "begin" })).toBeNull();
    const p = (team: Team | null) => ({ team, connected: true });
    expect(teamsReady([p(0), p(1), p(null)])).toBe(false);
    expect(teamsReady([p(null), p(null), p(null), p(null)])).toBe(true);
  });

  it("losuje po równo, a spóźnieni wzmacniają słabszych", () => {
    const { room, teams } = table(7);
    room.control({ type: "start", gameId: "anislowa" });
    room.control({ type: "shuffle-teams" });
    expect(teams().filter((t) => t === 0).length).toBe(4);
    expect(teams().filter((t) => t === 1).length).toBe(3);
    room.control({ type: "begin" });
    room.control({ type: "skip" });
    room.join("Spóźnialski", "budzik");
    expect(teams().at(-1)).toBe(1);
  });

  it("punkty i zwycięstwo należą do całej drużyny", () => {
    const { room, ids, pick } = table(4);
    room.control({ type: "start", gameId: "anislowa" });
    ids.forEach((_, i) => pick(i, i % 2));
    room.control({ type: "begin" });
    room.control({ type: "skip" });
    room.control({ type: "skip" });
    const judge = ids.find((_, i) => i % 2 === 1)!;
    expect(room.action(judge, { type: "card", round: 0, card: 0, result: "guessed" })).toBeNull();
    for (let i = 0; i < 40 && room.screenState().phase === "game"; i++) room.control({ type: "skip" });
    const s = room.screenState();
    expect(s.phase).toBe("results");
    expect(s.players.map((p) => p.score)).toEqual([100, 0, 100, 0]);
    expect(s.line!.text).toContain("Ogórki");
    room.control({ type: "skip" });
    expect(room.screenState().phase).toBe("ranking");
    room.control({ type: "skip" });
    expect(room.screenState()).toMatchObject({ phase: "lobby", gameId: null, results: null });
  });
});
