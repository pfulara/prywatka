"use client";
import {
  ERROR_TEXT,
  type AvatarId,
  type ClientToServer,
  type Control,
  type ErrorCode,
  type PlayerState,
  type Reply,
  type ScreenState,
  type ServerToClient,
} from "@imprezownia/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { SCREEN_KEY, savedScreen, seatKey, storage } from "./storage";

type GameSocket = Socket<ServerToClient, ClientToServer>;

export function serverUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SERVER_URL || `${location.protocol}//${location.hostname}:4100`
  );
}

export type Status =
  | "connecting"
  | "join" // pokój istnieje, trzeba się przedstawić
  | "live"
  | "no-room"
  | "kicked"
  | "expired"
  | "replaced"
  | "error";

interface Conn<S> {
  status: Status;
  state: S | null;
  /** Połączenie zerwane w trakcie; stan na ekranie może być nieaktualny. */
  offline: boolean;
  /** Różnica zegarów: czas serwera minus czas urządzenia. */
  offset: number;
  error: string | null;
}

const TIMEOUT = 8000;

function useConnection<S extends ScreenState | PlayerState>(
  onConnect: (socket: GameSocket) => Promise<Status | { error: ErrorCode }>,
  key: string,
) {
  const [conn, setConn] = useState<Conn<S>>({
    status: "connecting",
    state: null,
    offline: false,
    offset: 0,
    error: null,
  });
  const ref = useRef<GameSocket | null>(null);
  const connectRef = useRef(onConnect);
  useEffect(() => {
    connectRef.current = onConnect;
  });

  useEffect(() => {
    const patch = (p: Partial<Conn<S>>) => setConn((c) => ({ ...c, ...p }));
    const s: GameSocket = io(serverUrl(), { autoConnect: false, reconnectionDelayMax: 3000 });
    ref.current = s;

    s.on("connect", async () => {
      try {
        const r = await connectRef.current(s);
        if (typeof r === "string") patch({ status: r, offline: false, error: null });
        else patch({ status: "error", offline: false, error: ERROR_TEXT[r.error] });
      } catch {
        // Serwer nie odpowiedział na czas: rozłącz i pozwól połączyć się od nowa.
        if (ref.current === s) s.disconnect().connect();
      }
    });
    s.on("disconnect", () => patch({ offline: true }));
    s.on("state", (state) => {
      patch({ state: state as S, status: "live", offset: state.serverNow - Date.now() });
    });
    s.on("closed", (reason) => patch({ status: reason, state: null }));

    // Telefon po odblokowaniu potrafi trzymać martwe gniazdo; budzimy je od razu.
    const wake = () => {
      if (document.visibilityState === "visible" && !s.connected) s.connect();
    };
    document.addEventListener("visibilitychange", wake);
    // Odroczenie sprawia, że podwójny montaż w trybie deweloperskim nie otworzy dwóch pokoi.
    const t = setTimeout(() => s.connect(), 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", wake);
      ref.current = null;
      s.removeAllListeners();
      s.disconnect();
    };
  }, [key]);

  const call = useCallback(async (run: (s: GameSocket) => Promise<Reply>): Promise<string | null> => {
    const s = ref.current;
    if (!s?.connected) return "Brak połączenia. Próbuję wrócić do gry.";
    try {
      const r = await run(s);
      return r.ok ? null : ERROR_TEXT[r.error];
    } catch {
      return "Serwer nie odpowiada. Spróbuj jeszcze raz.";
    }
  }, []);
  const control = useCallback(
    (cmd: Control) => call((s) => s.timeout(TIMEOUT).emitWithAck("control", cmd)),
    [call],
  );
  return { ...conn, call, control };
}

export function useScreen() {
  return useConnection<ScreenState>(async (s) => {
    const saved = savedScreen();
    if (saved) {
      const r = await s.timeout(TIMEOUT).emitWithAck("screen:resume", saved);
      if (r.ok) return "live";
      if (r.error !== "no-room" && r.error !== "no-session") return { error: r.error };
      storage.remove(SCREEN_KEY);
    }
    const r = await s.timeout(TIMEOUT).emitWithAck("screen:create");
    if (!r.ok) return { error: r.error };
    storage.set(SCREEN_KEY, JSON.stringify({ code: r.code, token: r.token }));
    return "live";
  }, "screen");
}

export function usePlayer(code: string) {
  const tokenRef = useRef<string | null>(null);
  const [takenAvatars, setTakenAvatars] = useState<AvatarId[]>([]);
  const conn = useConnection<PlayerState>(async (s) => {
    const token = tokenRef.current ?? storage.get(seatKey(code));
    if (token) {
      const r = await s.timeout(TIMEOUT).emitWithAck("player:resume", { code, token });
      if (r.ok) return "live";
      if (r.error === "rate-limit") return { error: r.error };
      tokenRef.current = null;
      storage.remove(seatKey(code));
      if (r.error === "no-room") return "no-room";
    }
    const r = await s.timeout(TIMEOUT).emitWithAck("room:check", { code });
    if (r.ok) {
      setTakenAvatars(r.takenAvatars);
      return "join";
    }
    return r.error === "no-room" || r.error === "bad-request" ? "no-room" : { error: r.error };
  }, code);

  /** Pobiera na nowo zajęte postacie: ktoś mógł usiąść w czasie wpisywania ksywki. */
  const { status, call } = conn;
  const refreshTaken = useCallback(
    () =>
      call(async (s) => {
        const r = await s.timeout(TIMEOUT).emitWithAck("room:check", { code });
        if (r.ok) setTakenAvatars(r.takenAvatars);
        return r;
      }),
    [call, code],
  );
  useEffect(() => {
    if (status !== "join") return;
    const t = setInterval(refreshTaken, 3000);
    return () => clearInterval(t);
  }, [status, refreshTaken]);

  const join = (name: string, avatar: AvatarId) =>
    conn.call(async (s) => {
      const r = await s.timeout(TIMEOUT).emitWithAck("player:join", { code, name, avatar });
      if (r.ok) {
        tokenRef.current = r.token;
        storage.set(seatKey(code), r.token);
      } else if (r.error === "avatar-taken") void refreshTaken();
      return r;
    });
  const act = (action: unknown) =>
    conn.call((s) => s.timeout(TIMEOUT).emitWithAck("action", action));
  return { ...conn, join, act, takenAvatars };
}
