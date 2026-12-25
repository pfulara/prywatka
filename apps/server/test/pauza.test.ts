import { AVATAR_IDS } from "@imprezownia/shared";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QUESTION_MS } from "../src/games/quiz";
import { INTRO_MS, Room } from "../src/rooms/Room";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function table() {
  const room = new Room("ABCD", () => {});
  const ids = ["Ola", "Kuba"].map((n, i) => {
    const r = room.join(n, AVATAR_IDS[i]!);
    if ("error" in r) throw new Error(r.error);
    return r.player.id;
  });
  return { room, ids };
}

it("pauza zatrzymuje zegar, a po wznowieniu zostaje tyle samo czasu", () => {
  const { room, ids } = table();
  expect(room.control({ type: "pause" })).toBe("not-allowed");
  room.control({ type: "start", gameId: "quiz" });
  vi.advanceTimersByTime(INTRO_MS + 5);
  vi.advanceTimersByTime(4_000);
  const before = room.screenState();
  const left = before.deadline! - Date.now();

  expect(room.control({ type: "pause" })).toBeNull();
  expect(room.control({ type: "pause" })).toBe("not-allowed");
  const paused = room.screenState();
  expect(paused.pausedAt).toBe(Date.now());
  vi.advanceTimersByTime(QUESTION_MS * 3);
  // Nic nie ruszyło: ta sama runda, odpowiedzi i pomijanie są zablokowane.
  expect(room.screenState()).toMatchObject({ phase: "game", view: { round: 0, phase: "question" } });
  expect(room.action(ids[0]!, { round: 0, choice: 0 })).toBe("not-allowed");
  expect(room.control({ type: "skip" })).toBe("not-allowed");
  expect(room.playerState(ids[0]!).pausedAt).toBe(paused.pausedAt);

  expect(room.control({ type: "resume" })).toBeNull();
  const after = room.screenState();
  expect(after.pausedAt).toBeNull();
  expect(after.deadline! - Date.now()).toBe(left);
  expect(room.action(ids[0]!, { round: 0, choice: 0 })).toBeNull();
  vi.advanceTimersByTime(left + 5);
  expect(room.screenState().view).toMatchObject({ phase: "reveal" });
  room.dispose();
});

it("w pauzie można zakończyć grę i usunąć gościa", () => {
  const { room, ids } = table();
  room.join("Ala", AVATAR_IDS[2]!);
  room.control({ type: "start", gameId: "quiz" });
  room.control({ type: "pause" });
  expect(room.control({ type: "kick", playerId: ids[1]! })).toBeNull();
  expect(room.control({ type: "lobby" })).toBeNull();
  expect(room.screenState()).toMatchObject({ phase: "lobby", pausedAt: null });
  expect(room.control({ type: "resume" })).toBe("not-allowed");
  room.dispose();
});
