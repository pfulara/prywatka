import { tabuCards } from "@imprezownia/content";
import { normalizeAnswer, type Team } from "@imprezownia/shared";
import { describe, expect, it } from "vitest";
import { anislowa, PLAY_MS } from "../src/games/anislowa";
import type { GameCtx } from "../src/games/types";

// Nazwa zdradza drużynę: o… to drużyna 0, p… to drużyna 1.
const ctx = (ids = ["o1", "o2", "p1", "p2"], offline: string[] = []): GameCtx => ({
  now: 1000,
  players: ids.map((id) => ({ id, connected: !offline.includes(id), team: (id[0] === "o" ? 0 : 1) as Team })),
  hostId: "o1",
  random: Math.random,
  used: new Set(),
});
const begin = () => {
  const s = anislowa.init(ctx());
  const describer = s.describerId;
  const mate = describer === "o1" ? "o2" : "o1";
  anislowa.onAction(s, describer, { type: "start", round: 0 }, ctx());
  const card = (who: string, n: number, result: string) =>
    anislowa.onAction(s, who, { type: "card", round: 0, card: n, result }, ctx());
  return { s, describer, mate, card };
};

describe("ani słowa", () => {
  it("hasło widzą tylko opisujący i przeciwnicy", () => {
    const { s, describer, mate } = begin();
    const word = s.card.word;
    const sees = (id: string) => JSON.stringify(anislowa.playerView(s, id)).includes(JSON.stringify(word));
    expect([describer, "p1", "p2"].map(sees)).toEqual([true, true, true]);
    expect(sees(mate)).toBe(false);
    expect(JSON.stringify(anislowa.screenView(s))).not.toContain(JSON.stringify(word));
    const fresh = anislowa.init(ctx());
    expect(anislowa.playerView(fresh, "p1")).toMatchObject({ phase: "ready", card: null });
  });

  it("przeciwnicy dają +1 i −1, a pasuje tylko opisujący", () => {
    const { s, describer, mate, card } = begin();
    expect(card(describer, 0, "guessed")).toBe(false);
    expect(card(mate, 0, "guessed")).toBe(false);
    expect(card("p1", 0, "pass")).toBe(false);
    expect(card("p1", 0, "guessed")).toBe(true);
    expect(card("p2", 0, "guessed")).toBe(false);
    expect(card("p2", 1, "guessed")).toBe(true);
    expect(card(describer, 2, "pass")).toBe(true);
    expect(card("p1", 3, "taboo")).toBe(true);
    expect(s.points).toEqual([1, 0]);
    expect(Object.fromEntries(anislowa.scores(s))).toEqual({ o1: 1, o2: 1, p1: 0, p2: 0 });
    expect(anislowa.onAction(s, "p1", { type: "card", round: 0, card: 4, result: "guessed" }, ctx2(PLAY_MS))).toBe(false);
  });

  it("drużyny i osoby opisują po równo", () => {
    for (const ids of [["o1", "o2", "p1", "p2"], ["o1", "o2", "o3", "p1", "p2"]]) {
      const s = anislowa.init(ctx(ids));
      const who: string[] = [];
      while (!anislowa.isDone(s)) {
        if (s.phase === "ready") who.push(s.describerId);
        anislowa.onTimer(s, ctx(ids));
      }
      expect(who.filter((id) => id[0] === "o")).toHaveLength(who.length / 2);
      expect(who.map((id) => id[0]).join("")).toMatch(/^(op)+$/);
      expect(new Set(who).size).toBe(ids.length);
    }
  });

  it("zastępuje nieobecnych", () => {
    const s = anislowa.init(ctx());
    const gone = s.describerId;
    anislowa.onPlayersChanged(s, ctx(undefined, [gone]));
    expect(s.describerId).not.toBe(gone);
    anislowa.onTimer(s, ctx());
    anislowa.onPlayersChanged(s, ctx([gone, "p1", "p2"]));
    expect(s.phase).toBe("recap");
  });

  it("hasło nie powtarza się wśród zakazanych słów", () => {
    expect(new Set(tabuCards.map((c) => c.word)).size).toBe(tabuCards.length);
    for (const c of tabuCards) {
      expect(new Set(c.forbidden).size).toBe(5);
      expect(c.forbidden.map(normalizeAnswer), c.word).not.toContain(normalizeAnswer(c.word));
    }
  });
});

const ctx2 = (later: number): GameCtx => ({ ...ctx(), now: 1001 + later });
