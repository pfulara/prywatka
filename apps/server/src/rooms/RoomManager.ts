import { randomInt } from "node:crypto";
import { Room } from "./Room";

/** Same spółgłoski bez liter mylących się na ekranie: z samogłosek powstają słowa, także brzydkie. */
const LETTERS = "BCDFGHJKMNPRSTWZ";
const BLOCKED = new Set(["HWDP", "CHWD", "KRWM", "KRWN", "JBCM", "PRDL"]);
export const IDLE_MS = 2 * 60 * 60_000;
const MAX_ROOMS = 300;

export class RoomManager {
  private rooms = new Map<string, Room>();

  constructor(
    private readonly onChange: (room: Room, screenOnly: boolean) => void,
    private readonly onExpire: (room: Room) => void,
  ) {}

  create(): Room | null {
    if (this.rooms.size >= MAX_ROOMS) return null;
    let code: string;
    do {
      code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
    } while (this.rooms.has(code) || BLOCKED.has(code));
    const room = new Room(code, this.onChange);
    this.rooms.set(code, room);
    return room;
  }

  get(code: string): Room | undefined {
    return this.rooms.get(code);
  }

  sweep(now = Date.now()) {
    for (const room of this.rooms.values()) {
      if (now - room.lastActivity < IDLE_MS) continue;
      this.rooms.delete(room.code);
      this.onExpire(room);
      room.dispose();
    }
  }

  dispose() {
    for (const room of this.rooms.values()) room.dispose();
    this.rooms.clear();
  }
}
