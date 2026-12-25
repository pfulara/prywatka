import type { AddressInfo } from "node:net";
import { AVATAR_IDS, type ClientToServer, PlayerState, ScreenState, ServerToClient } from "@imprezownia/shared";
import { io, type Socket } from "socket.io-client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { rankResults } from "../src/rooms/Room";
import { IDLE_MS } from "../src/rooms/RoomManager";
import { createGameServer } from "../src/server";

type Client = Socket<ServerToClient, ClientToServer> & {
  last?: ScreenState | PlayerState;
  closedWith?: string;
};
let server: ReturnType<typeof createGameServer>;
let clients: Client[];
let url: string;

beforeEach(async () => {
  server = createGameServer({ origin: true, trustProxy: false });
  await new Promise<void>((r) => server.http.listen(0, r));
  url = `http://localhost:${(server.http.address() as AddressInfo).port}`;
  clients = [];
  seat = 0;
});
afterEach(async () => {
  clients.forEach((c) => c.close());
  await server.close();
});

function connect(): Client {
  const c: Client = io(url, { transports: ["websocket"], forceNew: true });
  c.on("state", (s) => (c.last = s));
  c.on("closed", (r) => (c.closedWith = r));
  clients.push(c);
  return c;
}
const until = async (check: () => unknown) => {
  for (let i = 0; i < 200; i++) {
    if (check()) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error(`Nie doczekano się: ${check}`);
};
async function open() {
  const screen = connect();
  const r = await screen.emitWithAck("screen:create");
  if (!r.ok) throw new Error(r.error);
  return { screen, ...r };
}
let seat = 0;
async function join(code: string, name: string) {
  const c = connect();
  const avatar = AVATAR_IDS[seat++ % AVATAR_IDS.length]!;
  const r = await c.emitWithAck("player:join", { code, name, avatar });
  if (!r.ok) throw new Error(r.error);
  await until(() => c.last);
  return { c, token: r.token, id: (c.last as PlayerState).me };
}

it("rozgrywa quiz od wejścia do rankingu", async () => {
  const { screen, code } = await open();
  const a = await join(code.toLowerCase(), "Ola");
  const b = await join(code, "Kuba");
  expect(await b.c.emitWithAck("control", { type: "start", gameId: "quiz" })).toMatchObject({
    error: "not-allowed",
  });
  expect(await a.c.emitWithAck("control", { type: "start", gameId: "quiz" })).toEqual({ ok: true });
  await screen.emitWithAck("control", { type: "skip" });
  for (let round = 0; round < 10; round++) {
    await until(() => a.c.last?.view?.round === round && a.c.last.view.phase === "question");
    expect(JSON.stringify(a.c.last)).not.toContain('"token"');
    await a.c.emitWithAck("action", { round, choice: 0 });
    await b.c.emitWithAck("action", { round, choice: 1 });
    await until(() => screen.last?.view?.phase === "reveal");
    expect(screen.last!.view).toMatchObject({ correct: expect.any(Number) });
    await screen.emitWithAck("control", { type: "skip" });
  }
  await until(() => screen.last?.phase === "results");
  expect(screen.last!.results).toHaveLength(2);
  expect(screen.last!.results![0]!.place).toBe(1);
  // Najpierw wynik gry, potem ranking wieczoru, a na koniec wszyscy wracają do lobby.
  expect(screen.last!.deadline).not.toBeNull();
  await screen.emitWithAck("control", { type: "skip" });
  await until(() => a.c.last?.phase === "ranking");
  await a.c.emitWithAck("control", { type: "skip" });
  await until(() => a.c.last?.phase === "lobby" && b.c.last?.phase === "lobby");
  expect(Math.max(...a.c.last!.players.map((p) => p.score))).toBe(100);
  expect(await a.c.emitWithAck("control", { type: "start", gameId: "quiz" })).toEqual({ ok: true });
});

it("odrzuca zły kod, zajętą ksywkę i śmieciowe dane", async () => {
  const { code } = await open();
  await join(code, "Łukasz");
  const c = connect();
  const avatar = "radio" as const;
  expect(AVATAR_IDS[0]).not.toBe(avatar);
  expect(await c.emitWithAck("player:join", { code, name: "Ola", avatar: AVATAR_IDS[0] })).toMatchObject({
    error: "avatar-taken",
  });
  expect(await c.emitWithAck("player:join", { code, name: "lukasz", avatar })).toMatchObject({
    error: "name-taken",
  });
  expect(await c.emitWithAck("player:join", { code, name: "  ", avatar })).toMatchObject({
    error: "bad-request",
  });
  expect(await c.emitWithAck("room:check", { code: "AAAA" })).toMatchObject({ error: "no-room" });
  expect(await c.emitWithAck("action", {})).toMatchObject({ error: "no-session" });
  // brak funkcji ack nie może wywrócić serwera
  (c as unknown as { emit: (...a: unknown[]) => void }).emit("player:join", null);
  expect(await c.emitWithAck("room:check", { code })).toEqual({
    ok: true,
    takenAvatars: [AVATAR_IDS[0]],
  });
});

it("po zerwaniu oddaje miejsce, a gospodarzem zostaje kolejna osoba", async () => {
  const { screen, code } = await open();
  const a = await join(code, "Ola");
  const b = await join(code, "Kuba");
  const host = () => screen.last!.players.find((p) => p.isHost)!.id;
  a.c.close();
  await until(() => host() === b.id);
  const again = connect();
  expect(await again.emitWithAck("player:resume", { code, token: a.token })).toEqual({ ok: true });
  await until(() => host() === a.id);
  expect((again.last as PlayerState).me).toBe(a.id);
  expect(screen.last!.players).toHaveLength(2);
});

it("nieobecna osoba nie blokuje rundy i wraca do trwającego pytania", async () => {
  const { screen, code } = await open();
  const a = await join(code, "Ola");
  const b = await join(code, "Kuba");
  await screen.emitWithAck("control", { type: "start", gameId: "quiz" });
  await screen.emitWithAck("control", { type: "skip" });
  await a.c.emitWithAck("action", { round: 0, choice: 0 });
  expect(screen.last!.view!.phase).toBe("question");
  b.c.close();
  await until(() => screen.last!.view!.phase === "reveal");
  const again = connect();
  await again.emitWithAck("player:resume", { code, token: b.token });
  await until(() => again.last?.view?.round === 0);
});

it("usuwa gracza, zastępuje starą kartę i przywraca ekran", async () => {
  const { screen, code, token } = await open();
  const a = await join(code, "Ola");
  const second = connect();
  await second.emitWithAck("player:resume", { code, token: a.token });
  await until(() => a.c.closedWith === "replaced");
  expect(screen.last!.players[0]!.connected).toBe(true);
  await screen.emitWithAck("control", { type: "kick", playerId: a.id });
  await until(() => second.closedWith === "kicked" && screen.last!.players.length === 0);
  const tv = connect();
  expect(await tv.emitWithAck("screen:resume", { code, token: "x".repeat(24) })).toMatchObject({
    error: "no-session",
  });
  expect(await tv.emitWithAck("screen:resume", { code, token })).toEqual({ ok: true });
});

it("mieści 16 osób i zamyka bezczynny pokój", async () => {
  const { screen, code } = await open();
  for (let i = 0; i < 16; i++) await join(code, `Gracz ${i}`);
  const c = connect();
  expect(
    await c.emitWithAck("player:join", { code, name: "Spóźnialski", avatar: "radio" }),
  ).toMatchObject({ error: "full" });
  server.rooms.sweep(Date.now() + IDLE_MS + 1);
  await until(() => screen.closedWith === "expired");
});

it("blokuje zgadywanie kodów", async () => {
  const c = connect();
  for (let i = 0; i < 30; i++) await c.emitWithAck("room:check", { code: "AAAA" });
  expect(await c.emitWithAck("room:check", { code: "AAAA" })).toMatchObject({
    error: "rate-limit",
  });
});

it("przelicza wynik gry na 0–100 i rozpoznaje remisy", () => {
  const raw = new Map([["a", 4000], ["b", 2000], ["c", 4000]]);
  expect(rankResults(["a", "b", "c", "d"], raw).map((r) => [r.playerId, r.points, r.place])).toEqual([
    ["a", 100, 1],
    ["c", 100, 1],
    ["b", 50, 3],
    ["d", 0, 4],
  ]);
  expect(rankResults(["a"], new Map())[0]!.points).toBe(0);
});

it("/status podaje tylko liczbę pokoi i obecnych graczy w grach", async () => {
  const status = async () => (await fetch(`${url}/status`)).json();
  expect(await status()).toEqual({ rooms: 0, players: 0 });
  const { screen, code } = await open();
  await open();
  await join(code, "Ola");
  const { c: kuba } = await join(code, "Kuba");
  expect(await status()).toEqual({ rooms: 2, players: 0 });
  await screen.emitWithAck("control", { type: "start", gameId: "quiz" });
  expect(await status()).toEqual({ rooms: 2, players: 2 });
  kuba.close();
  await until(() => screen.last?.players.some((p) => !p.connected));
  expect(await status()).toEqual({ rooms: 2, players: 1 });
  await screen.emitWithAck("control", { type: "lobby" });
  expect(await status()).toEqual({ rooms: 2, players: 0 });
});
