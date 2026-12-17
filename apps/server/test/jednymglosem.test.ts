import { jednymglosemPrompts } from "@imprezownia/content";
import { describe, expect, it } from "vitest";
import { groupAnswers, jednymglosem, ROUNDS } from "../src/games/jednymglosem";
import type { GameCtx } from "../src/games/types";

const ctx = (over: Partial<GameCtx> = {}): GameCtx => ({
  now: 1000,
  players: ["a", "b", "c"].map((id) => ({ id, connected: true })),
  hostId: "a",
  random: Math.random,
  used: new Set(),
  ...over,
});
const group = (answers: string[]) =>
  groupAnswers(new Map(answers.map((t, i) => [String(i), t]))).map((g) => [g.text, g.playerIds.length]);
const play = (answers: Record<string, string>) => {
  const s = jednymglosem.init(ctx());
  for (const [id, text] of Object.entries(answers))
    expect(jednymglosem.onAction(s, id, { type: "answer", round: 0, text }, ctx())).toBe(true);
  return s;
};

describe("Jednym głosem", () => {
  it("rozpoznaje te same odpowiedzi mimo zapisu, końcówki i literówki", () => {
    expect(group(["Kawa", "kawę", "KAWA!", "herbata"])).toEqual([["Kawa", 3], ["herbata", 1]]);
    expect(group(["pomidory", "pomidorry", "ser"])).toEqual([["pomidory", 2], ["ser", 1]]);
    expect(group(["kot", "koc"])).toHaveLength(2);
    expect(group(["🍕", "🍕", "🍺"])).toEqual([["🍕", 2], ["🍺", 1]]);
    expect(group([])).toEqual([]);
  });

  it("ukrywa odpowiedzi do końca pytania", () => {
    const s = play({ a: "mleko" });
    expect(jednymglosem.screenView(s)).toMatchObject({ groups: [], answeredIds: ["a"] });
    expect(JSON.stringify([jednymglosem.screenView(s), jednymglosem.playerView(s, "b")])).not.toContain("mleko");
    expect(jednymglosem.onAction(s, "a", { type: "answer", round: 0, text: "ser" }, ctx())).toBe(false);
  });

  it("daje 100 punktów za każdą inną osobę i liczy je raz", () => {
    const s = play({ a: "mleko", b: "mleko", c: "ser" });
    expect(s.phase).toBe("reveal");
    expect(jednymglosem.playerView(s, "a")).toMatchObject({ myPoints: 100, myTotal: 100 });
    jednymglosem.onTimer(s, ctx());
    expect(Object.fromEntries(jednymglosem.scores(s))).toEqual({ a: 100, b: 100, c: 0 });
    expect(jednymglosem.screenView(s).scores).toMatchObject({ a: 100, b: 100 });
  });

  it("pozwala łączyć odpowiedzi tylko gospodarzowi i tylko po odsłonięciu", () => {
    const s = play({ a: "auto", b: "samochód", c: "auto" });
    const [x, y] = s.groups.map((g) => g.id);
    const merge = { type: "merge", round: 0, a: y, b: x };
    expect(jednymglosem.playerView(s, "b")).toMatchObject({ canMerge: false });
    expect(jednymglosem.playerView(s, "a")).toMatchObject({ canMerge: true });
    expect(jednymglosem.onAction(s, "b", merge, ctx())).toBe(false);
    expect(jednymglosem.onAction(s, "a", { ...merge, b: y }, ctx())).toBe(false);
    expect(jednymglosem.onAction(s, "a", merge, ctx())).toBe(true);
    expect(jednymglosem.onAction(s, "a", merge, ctx())).toBe(false);
    expect(s.groups).toMatchObject([{ text: "auto" }]);
    jednymglosem.onTimer(s, ctx());
    expect([...jednymglosem.scores(s).values()]).toEqual([200, 200, 200]);
  });

  it("kończy się po wszystkich hasłach, nawet bez odpowiedzi", () => {
    const s = jednymglosem.init(ctx());
    for (let i = 0; i < ROUNDS * 2; i++) jednymglosem.onTimer(s, ctx());
    expect(jednymglosem.isDone(s)).toBe(true);
  });

  it("ma co najmniej 150 różnych haseł", () => {
    expect(new Set(jednymglosemPrompts.map((p) => p.prompt)).size).toBe(jednymglosemPrompts.length);
    expect(jednymglosemPrompts.length).toBeGreaterThanOrEqual(150);
  });
});
