import { AVATAR_IDS, GAME_IDS } from "@imprezownia/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createNarrator, type LineKind } from "../src/rooms/narrator";
import { RANKING_MS, RESULTS_MS, Room } from "../src/rooms/Room";

describe("wodzirej", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("nie powtarza się, dopóki ma coś nowego", () => {
    const say = createNarrator(Math.random);
    const kinds: [LineKind, number][] = [["joined", 12], ["nobody", 10], ["winner", 8]];
    for (const [kind, count] of kinds)
      expect(new Set(Array.from({ length: count }, () => say(kind, { a: "Ola" }))).size).toBe(count);
    for (const game of GAME_IDS)
      for (let i = 0; i < 8; i++) expect(say("intro", { game })).not.toMatch(/[{}]/);
  });

  it("komentuje rundy, a po wynikach sam odsyła wszystkich do lobby", () => {
    const room = new Room("ABCD", () => {});
    const ids = ["Ola", "Kuba"].map((n, i) => {
      const r = room.join(n, AVATAR_IDS[i]!);
      if ("error" in r) throw new Error(r.error);
      return r.player.id;
    });
    room.control({ type: "start", gameId: "quiz" });
    room.control({ type: "skip" });
    expect(room.screenState().line).toBeNull();
    ids.forEach((id) => room.action(id, { round: 0, choice: 0 }));
    const line = room.screenState().line!;
    expect(line.text.length).toBeGreaterThan(5);
    // Wejście nowej osoby w trakcie omawiania rundy nie wywołuje drugiego komentarza.
    room.join("Grzegorz", "budzik");
    expect(room.screenState().line).toEqual(line);
    room.control({ type: "skip" });
    expect(room.screenState().line).toBeNull();
    for (let i = 0; i < 40 && room.screenState().phase === "game"; i++) room.control({ type: "skip" });
    expect(room.screenState()).toMatchObject({ phase: "results", duration: RESULTS_MS });
    vi.advanceTimersByTime(RESULTS_MS + 5);
    expect(room.screenState()).toMatchObject({ phase: "ranking", duration: RANKING_MS });
    vi.advanceTimersByTime(RANKING_MS + 5);
    expect(room.screenState()).toMatchObject({ phase: "lobby", deadline: null, gameId: null });
    room.dispose();
  });
});
