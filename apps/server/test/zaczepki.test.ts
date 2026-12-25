import { AVATAR_IDS, GAME_IDS, type GameId } from "@imprezownia/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QUESTION_MS } from "../src/games/quiz";
import { registry } from "../src/games/registry";
import { INTRO_MS, Room } from "../src/rooms/Room";

const NAMES = ["Ola", "Kuba", "Grzegorz", "Ala"];
const NUDGE_MS = QUESTION_MS * 0.55;

describe("zaczepki Wodzireja", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  function play(gameId: GameId, names = NAMES) {
    const onChange = vi.fn();
    const room = new Room("ABCD", onChange);
    const ids = names.map((n, i) => {
      const r = room.join(n, AVATAR_IDS[i]!);
      if ("error" in r) throw new Error(r.error);
      return r.player.id;
    });
    room.control({ type: "start", gameId });
    if (room.screenState().phase === "teams") {
      room.control({ type: "shuffle-teams" });
      room.control({ type: "begin" });
    }
    vi.advanceTimersByTime(INTRO_MS);
    expect(room.screenState().phase).toBe("game");
    return { room, ids, onChange, line: () => room.screenState().line?.text ?? null };
  }

  it("odzywa się raz, gdy nikt nie odpowiada, i tylko na telewizorze", () => {
    const { room, line, onChange } = play("quiz");
    vi.advanceTimersByTime(NUDGE_MS - 100);
    expect(line()).toBeNull();
    onChange.mockClear();
    vi.advanceTimersByTime(200);
    const said = line();
    expect(said).not.toBeNull();
    for (const n of NAMES) expect(said).not.toContain(n);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(room, true);
    vi.advanceTimersByTime(QUESTION_MS - NUDGE_MS - 200);
    expect(line()).toBe(said);
    room.dispose();
  });

  it("wymienia ksywkę ostatniej osoby, ale nie dwa razy z rzędu", () => {
    const { room, ids, line } = play("quiz");
    const round = (n: number) => {
      ids.slice(1).forEach((id) => room.action(id, { round: n, choice: 0 }));
      vi.advanceTimersByTime(NUDGE_MS + 5);
      const said = line();
      room.control({ type: "skip" });
      room.control({ type: "skip" });
      return said;
    };
    expect(round(0)).toContain("Ola");
    expect(round(1)).toBeNull();
    expect(round(2)).toContain("Ola");
    room.dispose();
  });

  it("nie wymienia nikogo, gdy spóźnia się kilka osób, i pomija nieobecnych", () => {
    const { room, ids, line } = play("quiz");
    room.action(ids[3]!, { round: 0, choice: 0 });
    room.setConnected(ids[2]!, false);
    vi.advanceTimersByTime(NUDGE_MS + 5);
    for (const n of NAMES) expect(line()).not.toContain(n);
    room.control({ type: "skip" });
    room.control({ type: "skip" });
    room.action(ids[3]!, { round: 1, choice: 0 });
    room.action(ids[1]!, { round: 1, choice: 0 });
    vi.advanceTimersByTime(NUDGE_MS + 5);
    expect(line()).toContain("Ola");
    room.dispose();
  });

  it("milczy w pauzie, a po niej czeka tyle, ile zostało", () => {
    const { room, line } = play("quiz");
    vi.advanceTimersByTime(NUDGE_MS - 1_000);
    room.control({ type: "pause" });
    vi.advanceTimersByTime(QUESTION_MS * 3);
    expect(line()).toBeNull();
    room.control({ type: "resume" });
    vi.advanceTimersByTime(900);
    expect(line()).toBeNull();
    vi.advanceTimersByTime(200);
    expect(line()).not.toBeNull();
    room.dispose();
  });

  it("w turach zaczepia osobę, której trwa tura", () => {
    const { room, line } = play("litera");
    const view = room.screenState().view!;
    const active = room.screenState().players.find((p) => "activeId" in view && p.id === view.activeId)!;
    vi.advanceTimersByTime(17_000);
    expect(line()).toContain(active.name);
    room.dispose();
  });

  it("nie przeszkadza w Szpiegu, przy muzyce, w Refleksie i grze na głos", () => {
    const quiet: GameId[] = ["szpieg", "melodia", "refleks", "slowozaslowo"];
    expect(GAME_IDS.filter((id) => !registry[id].awaited).sort()).toEqual([...quiet].sort());
    const { room, line } = play("szpieg");
    vi.advanceTimersByTime(10 * 60_000);
    expect(line()).toBeNull();
    room.dispose();
  });

  it.each(GAME_IDS.filter((id) => registry[id].awaited))("%s: przy pasywnym stole coś mówi", (id) => {
    const { room, line } = play(id);
    let said = false;
    for (let i = 0; i < 200 && !said; i++) {
      vi.advanceTimersByTime(500);
      said = line() !== null;
    }
    expect(said).toBe(true);
    expect(line()).not.toMatch(/[{}]/);
    expect((room.screenState().view as { phase: string }).phase).not.toMatch(/reveal|recap/);
    room.dispose();
  });
});
