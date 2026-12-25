import { z } from "zod";
import { AVATAR_IDS, GAME_IDS, NAME_MAX, type AvatarId, type GameId } from "./catalog";
import type { AnislowaPlayerView, AnislowaScreenView } from "./anislowa";
import type { SlowozaslowoPlayerView, SlowozaslowoScreenView } from "./slowozaslowo";
import type { DobranockaPlayerView, DobranockaScreenView } from "./dobranocka";
import type { KalamburyPlayerView, KalamburyScreenView } from "./kalambury";
import type { LiteraPlayerView, LiteraScreenView } from "./litera";
import type { MelodiaPlayerView, MelodiaScreenView } from "./melodia";
import type { NaokoPlayerView, NaokoScreenView } from "./naoko";
import type { JednymglosemPlayerView, JednymglosemScreenView } from "./jednymglosem";
import type { EmotkiPlayerView, EmotkiScreenView } from "./emotki";
import type { RefleksPlayerView, RefleksScreenView } from "./refleks";
import type { QuizPlayerView, QuizScreenView } from "./quiz";
import type { SciemaPlayerView, SciemaScreenView } from "./sciema";
import type { SzpiegPlayerView, SzpiegScreenView } from "./szpieg";
import type { Team } from "./teams";

const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{4}$/);
const token = z.string().min(16).max(64);

export const joinSchema = z.object({
  code,
  name: z
    .string()
    .transform((s) => s.replace(/[\p{C}\s]+/gu, " ").trim())
    .pipe(z.string().min(1).max(NAME_MAX)),
  avatar: z.enum(AVATAR_IDS),
});
export const resumeSchema = z.object({ code, token });
export const checkSchema = z.object({ code });
export const controlSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start"), gameId: z.enum(GAME_IDS) }),
  z.object({ type: z.literal("shuffle-teams") }),
  /** Drużyny gotowe, można zaczynać. */
  z.object({ type: z.literal("begin") }),
  z.object({ type: z.literal("skip") }),
  /** Zatrzymuje zegar, muzykę i głos u wszystkich; tylko gdy coś odlicza. */
  z.object({ type: z.literal("pause") }),
  z.object({ type: z.literal("resume") }),
  z.object({ type: z.literal("lobby") }),
  z.object({ type: z.literal("kick"), playerId: z.string() }),
]);
export type Control = z.infer<typeof controlSchema>;

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: AvatarId;
  connected: boolean;
  isHost: boolean;
  /** Punkty rankingu wieczoru. */
  score: number;
  team: Team | null;
}

export interface ResultRow {
  playerId: string;
  /** Punkty zdobyte w samej grze. */
  raw: number;
  /** Punkty dopisane do rankingu wieczoru, 0–100. */
  points: number;
  place: number;
}

export interface NarratorLine {
  id: number;
  text: string;
}

export interface RoomState {
  code: string;
  /** results: wynik skończonej gry, ranking: suma wieczoru; potem wszyscy wracają do lobby. */
  phase: "lobby" | "teams" | "intro" | "game" | "results" | "ranking";
  players: PublicPlayer[];
  gameId: GameId | null;
  /** Koniec bieżącego odliczania w czasie serwera. */
  deadline: number | null;
  /** Łączna długość odliczania w ms, do rysowania paska. */
  duration: number | null;
  /** Chwila pauzy w czasie serwera; zegar stoi na `deadline - pausedAt`. */
  pausedAt: number | null;
  serverNow: number;
  results: ResultRow[] | null;
  line: NarratorLine | null;
}

export interface ScreenState extends RoomState {
  role: "screen";
  view:
    | QuizScreenView
    | MelodiaScreenView
    | NaokoScreenView
    | JednymglosemScreenView
    | EmotkiScreenView
    | RefleksScreenView
    | SciemaScreenView
    | KalamburyScreenView
    | SzpiegScreenView
    | DobranockaScreenView
    | AnislowaScreenView
    | SlowozaslowoScreenView
    | LiteraScreenView
    | null;
}
export interface PlayerState extends RoomState {
  role: "player";
  me: string;
  view:
    | QuizPlayerView
    | MelodiaPlayerView
    | NaokoPlayerView
    | JednymglosemPlayerView
    | EmotkiPlayerView
    | RefleksPlayerView
    | SciemaPlayerView
    | KalamburyPlayerView
    | SzpiegPlayerView
    | DobranockaPlayerView
    | AnislowaPlayerView
    | SlowozaslowoPlayerView
    | LiteraPlayerView
    | null;
}

export type ErrorCode =
  | "bad-request"
  | "no-room"
  | "full"
  | "name-taken"
  | "avatar-taken"
  | "no-session"
  | "rate-limit"
  | "server-full"
  | "not-allowed";

export const ERROR_TEXT: Record<ErrorCode, string> = {
  "bad-request": "Coś tu się nie zgadza. Sprawdź wpisane dane.",
  "no-room": "Nie ma takiego pokoju. Sprawdź kod na ekranie.",
  full: "Pokój jest pełny. Więcej krzeseł nie mamy.",
  "name-taken": "Ta ksywka jest już zajęta. Wybierz inną.",
  "avatar-taken": "Tę postać ktoś właśnie zajął. Wybierz inną.",
  "no-session": "Twoje miejsce wygasło. Dołącz jeszcze raz.",
  "rate-limit": "Za dużo prób. Odczekaj minutę.",
  "server-full": "Wszystkie pokoje zajęte. Spróbuj za chwilę.",
  "not-allowed": "Teraz nie można tego zrobić.",
};

export type Reply<T = object> = ({ ok: true } & T) | { ok: false; error: ErrorCode };
type Ack<T = object> = (reply: Reply<T>) => void;

/** Odpowiedź GET /status. Jest publiczna, więc same liczby: bez kodów i ksywek. */
export interface ServerStatus {
  rooms: number;
  players: number;
}

export interface ClientToServer {
  "screen:create": (ack: Ack<{ code: string; token: string }>) => void;
  "screen:resume": (data: { code: string; token: string }, ack: Ack) => void;
  "room:check": (data: { code: string }, ack: Ack<{ takenAvatars: AvatarId[] }>) => void;
  "player:join": (
    data: { code: string; name: string; avatar: AvatarId },
    ack: Ack<{ token: string }>,
  ) => void;
  "player:resume": (data: { code: string; token: string }, ack: Ack) => void;
  control: (data: Control, ack: Ack) => void;
  action: (data: unknown, ack: Ack) => void;
}
export interface ServerToClient {
  state: (state: ScreenState | PlayerState) => void;
  closed: (reason: "kicked" | "expired" | "replaced") => void;
}
