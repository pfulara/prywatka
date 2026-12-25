import { createServer } from "node:http";
import {
  checkSchema,
  controlSchema,
  joinSchema,
  resumeSchema,
  type ClientToServer,
  type ErrorCode,
  type ServerToClient,
} from "@imprezownia/shared";
import { Server, type Socket } from "socket.io";
import { Limiter } from "./limiter";
import type { Room } from "./rooms/Room";
import { RoomManager } from "./rooms/RoomManager";

/** Do czego podpięte jest gniazdo. */
type Seat = { room: Room; playerId: string | null };
type Sock = Socket<ClientToServer, ServerToClient, Record<string, never>, { seat?: Seat }>;

export interface ServerOptions {
  /** Dozwolone adresy frontu; true przepuszcza każdy (tylko lokalnie). */
  origin: string[] | true;
  /** Czy ufać nagłówkowi X-Forwarded-For ustawianemu przez proxy hostingu. */
  trustProxy: boolean;
}

export function createGameServer({ origin, trustProxy }: ServerOptions) {
  const http = createServer((req, res) => {
    if (req.url === "/status") {
      // Same liczby, bez ciasteczek, więc może je czytać każda strona.
      res.writeHead(200, {
        "content-type": "application/json",
        "cache-control": "no-store",
        "access-control-allow-origin": "*",
      });
      return res.end(JSON.stringify(rooms.status()));
    }
    const ok = req.url === "/health";
    res.writeHead(ok ? 200 : 404, { "content-type": "text/plain" }).end(ok ? "ok" : "not found");
  });
  const io = new Server<ClientToServer, ServerToClient, Record<string, never>, { seat?: Seat }>(
    http,
    {
      cors: { origin },
      maxHttpBufferSize: 64 * 1024,
      pingInterval: 15_000,
      pingTimeout: 10_000,
    },
  );

  const channel = (room: Room) => `room:${room.code}`;
  const socketsOf = (room: Room) =>
    [...(io.sockets.adapter.rooms.get(channel(room)) ?? [])]
      .map((id) => io.sockets.sockets.get(id) as Sock | undefined)
      .filter((s): s is Sock => !!s?.data.seat);

  const send = (s: Sock) => {
    const { room, playerId } = s.data.seat!;
    s.emit("state", playerId ? room.playerState(playerId) : room.screenState());
  };
  const broadcast = (room: Room, screenOnly: boolean) =>
    socketsOf(room)
      .filter((s) => !screenOnly || !s.data.seat!.playerId)
      .forEach(send);
  const release = (s: Sock, reason: "kicked" | "expired" | "replaced") => {
    const seat = s.data.seat;
    if (!seat) return;
    s.data.seat = undefined;
    void s.leave(channel(seat.room));
    s.emit("closed", reason);
  };

  const rooms = new RoomManager(broadcast, (room) =>
    socketsOf(room).forEach((s) => release(s, "expired")),
  );
  // Goście z jednej imprezy mają wspólny adres IP, dlatego liczymy tylko nieudane próby.
  const badCodes = new Limiter(30, 60_000);
  // Lokalnie limit jest luźny, bo testy otwierają pokój za pokojem z jednego adresu.
  const creations = new Limiter(trustProxy ? 15 : 500, 10 * 60_000);
  const sweeper = setInterval(() => {
    rooms.sweep();
    badCodes.sweep();
    creations.sweep();
  }, 60_000);
  sweeper.unref();

  const ipOf = (s: Sock) => {
    const fwd = s.handshake.headers["x-forwarded-for"];
    // Ostatni wpis dopisuje proxy; wcześniejsze może podrobić klient.
    const last = trustProxy && typeof fwd === "string" ? fwd.split(",").at(-1)?.trim() : "";
    return last || s.handshake.address;
  };

  /** Opuszcza poprzednie miejsce, jeśli to samo gniazdo siada gdzie indziej. */
  const leave = (s: Sock) => {
    const seat = s.data.seat;
    if (!seat) return;
    s.data.seat = undefined;
    void s.leave(channel(seat.room));
    if (seat.playerId) seat.room.setConnected(seat.playerId, false);
  };
  const sit = (s: Sock, room: Room, playerId: string | null) => {
    s.data.seat = { room, playerId };
    void s.join(channel(room));
    if (!playerId) return send(s);
    // To samo miejsce otwarte w drugiej karcie: wygrywa najnowsza.
    for (const other of socketsOf(room))
      if (other !== s && other.data.seat?.playerId === playerId) release(other, "replaced");
    room.setConnected(playerId, true);
    send(s);
  };

  io.on("connection", (s: Sock) => {
    const ip = ipOf(s);

    /** Wspólna obsługa: walidacja i odpowiedź. Klient bez ack nie może wywrócić serwera. */
    const reply = (ack: unknown, result: ErrorCode | object | null) => {
      if (typeof ack !== "function") return;
      if (typeof result === "string") ack({ ok: false, error: result });
      else ack({ ok: true, ...result });
    };
    const findRoom = (code: string): Room | ErrorCode => {
      if (badCodes.blocked(ip)) return "rate-limit";
      const room = rooms.get(code);
      if (room) return room;
      badCodes.hit(ip);
      return "no-room";
    };

    s.on("screen:create", (ack) => {
      if (creations.blocked(ip)) return reply(ack, "rate-limit");
      const room = rooms.create();
      if (!room) return reply(ack, "server-full");
      creations.hit(ip);
      leave(s);
      reply(ack, { code: room.code, token: room.screenToken });
      sit(s, room, null);
    });

    s.on("screen:resume", (data, ack) => {
      const p = resumeSchema.safeParse(data);
      if (!p.success) return reply(ack, "bad-request");
      const room = findRoom(p.data.code);
      if (typeof room === "string") return reply(ack, room);
      if (room.screenToken !== p.data.token) return reply(ack, "no-session");
      leave(s);
      reply(ack, null);
      sit(s, room, null);
    });

    s.on("room:check", (data, ack) => {
      const p = checkSchema.safeParse(data);
      if (!p.success) return reply(ack, "bad-request");
      const room = findRoom(p.data.code);
      reply(ack, typeof room === "string" ? room : { takenAvatars: room.takenAvatars });
    });

    s.on("player:join", (data, ack) => {
      const p = joinSchema.safeParse(data);
      if (!p.success) return reply(ack, "bad-request");
      const room = findRoom(p.data.code);
      if (typeof room === "string") return reply(ack, room);
      leave(s);
      const joined = room.join(p.data.name, p.data.avatar);
      if ("error" in joined) return reply(ack, joined.error);
      reply(ack, { token: joined.player.token });
      sit(s, room, joined.player.id);
    });

    s.on("player:resume", (data, ack) => {
      const p = resumeSchema.safeParse(data);
      if (!p.success) return reply(ack, "bad-request");
      const room = findRoom(p.data.code);
      if (typeof room === "string") return reply(ack, room);
      const player = room.findByToken(p.data.token);
      if (!player) return reply(ack, "no-session");
      if (s.data.seat?.playerId !== player.id) leave(s);
      reply(ack, null);
      sit(s, room, player.id);
    });

    s.on("control", (data, ack) => {
      const seat = s.data.seat;
      const p = controlSchema.safeParse(data);
      if (!p.success) return reply(ack, "bad-request");
      if (!seat) return reply(ack, "no-session");
      const { room, playerId } = seat;
      if (playerId && playerId !== room.hostId) return reply(ack, "not-allowed");
      const cmd = p.data;
      if (cmd.type === "kick")
        for (const x of socketsOf(room))
          if (x.data.seat?.playerId === cmd.playerId) release(x, "kicked");
      reply(ack, room.control(cmd));
    });

    s.on("action", (data, ack) => {
      const seat = s.data.seat;
      if (!seat?.playerId) return reply(ack, "no-session");
      reply(ack, seat.room.action(seat.playerId, data));
    });

    s.on("disconnect", () => leave(s));
  });

  return {
    http,
    io,
    rooms,
    async close() {
      clearInterval(sweeper);
      rooms.dispose();
      await io.close();
    },
  };
}
