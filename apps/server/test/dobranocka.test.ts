import { dobranockaContent } from "@imprezownia/content";
import { describe, expect, it } from "vitest";
import { dobranocka, HAND, MAX_ROUNDS } from "../src/games/dobranocka";
import type { GameCtx } from "../src/games/types";

const used = new Set<string>();
const ctx = (ids = ["a", "b", "c"], offline: string[] = []): GameCtx => ({
  now: 1000,
  players: ids.map((id) => ({ id, connected: !offline.includes(id) })),
  hostId: "a",
  random: Math.random,
  used,
});
const start = () => {
  const s = dobranocka.init(ctx());
  const judge = s.judges[0]!;
  const others = ["a", "b", "c"].filter((id) => id !== judge);
  const play = (id: string) =>
    dobranocka.onAction(s, id, { type: "play", round: s.round, cardId: s.hands.get(id)![0]!.id }, ctx());
  return { s, judge, others, play };
};

describe("po dobranocce", () => {
  it("rozdaje różne karty i pokazuje każdemu tylko własne", () => {
    const { s, others } = start();
    const all = [...s.hands.values()].flat().map((c) => c.id);
    expect(all).toHaveLength(3 * HAND);
    expect(new Set(all).size).toBe(all.length);
    const foreign = s.hands.get(others[1]!)![0]!.text;
    expect(JSON.stringify(dobranocka.playerView(s, others[0]!))).not.toContain(foreign);
    expect(dobranocka.onAction(s, others[0]!, { type: "play", round: 0, cardId: s.hands.get(others[1]!)![0]!.id }, ctx())).toBe(false);
  });

  it("sędzia wybiera anonimową kartę, a jej autor dostaje punkt", () => {
    const { s, judge, others, play } = start();
    expect(play(judge)).toBe(false);
    expect(play(others[0]!)).toBe(true);
    expect(play(others[0]!)).toBe(false);
    expect(dobranocka.screenView(s)).toMatchObject({ phase: "pick", options: [], answeredIds: [others[0]] });
    play(others[1]!);
    expect(dobranocka.screenView(s)).toMatchObject({ phase: "judge", winner: null });
    expect(JSON.stringify(dobranocka.playerView(s, judge))).not.toContain("playerId");
    const choose = { type: "choose", round: 0, option: 1 };
    expect(dobranocka.onAction(s, others[0]!, choose, ctx())).toBe(false);
    expect(dobranocka.onAction(s, judge, { ...choose, option: 9 }, ctx())).toBe(false);
    expect(dobranocka.onAction(s, judge, choose, ctx())).toBe(true);
    expect([...dobranocka.scores(s)]).toEqual([[s.options[1]!.playerId, 1]]);
    dobranocka.onTimer(s, ctx());
    expect(s).toMatchObject({ round: 1, phase: "pick", winner: null });
    for (const hand of s.hands.values()) expect(hand).toHaveLength(HAND);
  });

  it("radzi sobie z ciszą, spóźnionymi i wyjściem sędziego", () => {
    const { s } = start();
    dobranocka.onTimer(s, ctx());
    expect(s.phase).toBe("reveal");
    const b = start();
    b.play(b.others[0]!);
    dobranocka.onPlayersChanged(b.s, ctx(undefined, [b.others[1]!]));
    expect(b.s.phase).toBe("judge");
    dobranocka.onPlayersChanged(b.s, ctx(b.others));
    expect(b.s).toMatchObject({ phase: "reveal", winner: null });
    const c = start();
    dobranocka.onPlayersChanged(c.s, ctx(["a", "b", "c", "nowa"]));
    expect(c.s.hands.get("nowa")).toHaveLength(HAND);
  });

  it("wystarcza kart na pełny stół i kończy się po ostatniej rundzie", () => {
    const ids = Array.from({ length: 16 }, (_, i) => `g${i}`);
    const s = dobranocka.init(ctx(ids));
    expect(s.judges).toHaveLength(MAX_ROUNDS);
    while (!dobranocka.isDone(s)) {
      const held = [...s.hands.values()].flat().map((c) => c.id);
      expect(held).toHaveLength(16 * HAND);
      expect(new Set(held).size).toBe(held.length);
      for (const id of ids)
        if (id !== s.judges[s.round])
          dobranocka.onAction(s, id, { type: "play", round: s.round, cardId: s.hands.get(id)![0]!.id }, ctx(ids));
      expect(s.options).toHaveLength(15);
      dobranocka.onTimer(s, ctx(ids));
      dobranocka.onTimer(s, ctx(ids));
    }
  });

  it("karty się nie powtarzają", () => {
    for (const list of [dobranockaContent.prompts, dobranockaContent.cards])
      expect(new Set(list.map((x) => x.text)).size).toBe(list.length);
  });
});
