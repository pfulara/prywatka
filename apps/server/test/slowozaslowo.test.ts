import type { SlowozaslowoScreenView, Team } from "@imprezownia/shared";
import { describe, expect, it } from "vitest";
import { DURATION, MAX_TURNS, ROUNDS, singleWords, slowozaslowo as game } from "../src/games/slowozaslowo";
import type { GameCtx } from "../src/games/types";

// Nazwa zdradza drużynę: o… to drużyna 0, p… to drużyna 1. Gospodarz o1.
const IDS = ["o1", "o2", "p1", "p2"];
const ctx = (ids = IDS, offline: string[] = [], now = 1000): GameCtx => ({
  now,
  players: ids.map((id) => ({ id, connected: !offline.includes(id), team: (id[0] === "o" ? 0 : 1) as Team })),
  hostId: "o1",
  random: Math.random,
  used: new Set(),
});
const begin = () => {
  const s = game.init(ctx());
  const act = (who: string | null, type: string, extra = {}) =>
    game.onAction(s, who!, { type, step: s.step, ...extra }, ctx());
  return { s, act, word: () => s.words[s.round]! };
};

describe("słowo za słowo", () => {
  it("hasło zna tylko para, a reszta dopiero po odkryciu", () => {
    const { s, act, word } = begin();
    const sees = (view: unknown) => JSON.stringify(view).includes(JSON.stringify(word()));
    const check = () => {
      for (const id of IDS) expect(sees(game.playerView(s, id))).toBe(s.pair.includes(id));
      expect(sees(game.screenView(s))).toBe(false);
    };
    check();
    act("o1", "endTurn");
    check();
    act("o1", "giveUp");
    expect(s.points).toEqual([0, 0]);
    for (const view of [game.screenView(s), ...IDS.map((id) => game.playerView(s, id))]) expect(sees(view)).toBe(true);
  });

  it("pierwsza tura rusza od razu, bez przygotowania", () => {
    const { s, act } = begin();
    expect(s.phase).toBe("play");
    expect(act(s.pair[0], "clue", { text: "trop" })).toBe(true);
    act("o1", "award");
    game.onTimer(s, ctx());
    expect(s).toMatchObject({ phase: "play", round: 1, turn: 0 });
    expect(game.timer(s)?.duration).toBe(DURATION.play);
  });

  it("podpowiedź to jedno słowo, inne niż hasło, od właściwej osoby", () => {
    const { s, act, word } = begin();
    const clue = (who: string | null, text: string) => act(who, "clue", { text });
    expect(clue(s.pair[1], "trop")).toBe(false);
    for (const bad of ["dwa słowa", word().toUpperCase(), "!?", "  ", "a".repeat(21)]) expect(clue(s.pair[0], bad), bad).toBe(false);
    expect(clue(s.pair[0], "trpo")).toBe(true);
    expect(clue(s.pair[0], "trop")).toBe(true);
    act("o1", "endTurn");
    expect(clue(s.pair[1], "ślad")).toBe(true);
    expect(game.screenView(s)).toMatchObject({ clues: [{ team: 0, text: "trop" }, { team: 1, text: "ślad" }] });
  });

  it("turę kończy czas albo gospodarz, a punkt dostaje drużyna, która zgadywała", () => {
    const { s, act } = begin();
    expect(game.timer(s)?.duration).toBe(90_000);
    for (const type of ["endTurn", "award", "giveUp"])
      for (const id of ["o2", "p1", "p2"]) expect(act(id, type)).toBe(false);
    const step = s.step;
    expect(act("o1", "endTurn")).toBe(true);
    expect(game.onAction(s, "o1", { type: "endTurn", step }, ctx())).toBe(false);
    expect(game.screenView(s)).toMatchObject({ team: 1, phase: "play" });
    game.onTimer(s, ctx());
    expect(game.screenView(s)).toMatchObject({ team: 0 });
    act("o1", "endTurn");
    const late = game.onAction(s, "o1", { type: "award", step: s.step }, ctx(IDS, [], 1001 + DURATION.play));
    expect(late).toBe(false);
    expect(act("o1", "award")).toBe(true);
    expect(act("o1", "award")).toBe(false);
    expect(s).toMatchObject({ points: [0, 1], winner: 1, phase: "reveal" });
    expect(Object.fromEntries(game.scores(s))).toEqual({ o1: 0, o2: 0, p1: 1, p2: 1 });
  });

  it("ma sześć haseł, drużyny zaczynają na zmianę, a pary się zmieniają", () => {
    const { s } = begin();
    const starts: Team[] = [];
    const pairs: string[] = [];
    let turns = 0;
    while (!game.isDone(s)) {
      if (s.phase === "play" && s.turn === 0) {
        starts.push((game.screenView(s) as SlowozaslowoScreenView).team);
        pairs.push(s.pair.join());
      }
      if (s.phase === "play") turns++;
      game.onTimer(s, ctx());
    }
    expect(starts).toEqual([0, 1, 0, 1, 0, 1]);
    expect(turns).toBe(ROUNDS * MAX_TURNS);
    expect(pairs[0]).not.toBe(pairs[1]);
    expect(new Set(s.words).size).toBe(ROUNDS);
  });

  it("czeka na powrót osoby podpowiadającej, a zastępuje ją, gdy wyjdzie", () => {
    const { s } = begin();
    const first = s.pair[0]!;
    game.onPlayersChanged(s, ctx(IDS, [first]));
    expect(s.pair[0]).toBe(first);
    game.onPlayersChanged(s, ctx(IDS.filter((id) => id !== first)));
    expect(s.pair[0]).toBe(first === "o1" ? "o2" : "o1");
    expect(s.phase).toBe("play");
  });

  it("wszystkie hasła są jednowyrazowe", () => {
    expect(singleWords.length).toBeGreaterThan(400);
    expect(singleWords.every((c) => !/\s/.test(c.word))).toBe(true);
  });
});
