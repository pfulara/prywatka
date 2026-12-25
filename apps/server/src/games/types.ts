import type { GameId, PlayerState, ScreenState, Team } from "@imprezownia/shared";

export interface GamePlayer {
  id: string;
  connected: boolean;
  /** Ustawione tylko w grach drużynowych. */
  team?: Team | null;
}

export interface GameCtx {
  now: number;
  /** Aktualny skład pokoju; może się zmieniać w trakcie gry. */
  players: GamePlayer[];
  hostId: string | null;
  random: () => number;
  /** Treści użyte już w tym pokoju. Gra dopisuje tu identyfikatory. */
  used: Set<string>;
}

/**
 * Logika jednej gry. Nie zna gniazd ani zegara: Room przekazuje jej akcje i czas,
 * a potem wysyła każdemu jego własny widok. Widoki nie mogą zdradzać sekretów.
 */
export interface GameModule<S = unknown> {
  id: GameId;
  init(ctx: GameCtx): S;
  /**
   * Zwraca false, gdy akcja jest niepoprawna lub spóźniona, a "screen", gdy zmienił się
   * tylko wspólny ekran i nie trzeba nic wysyłać na telefony.
   */
  onAction(state: S, playerId: string, action: unknown, ctx: GameCtx): boolean | "screen";
  /** Minął termin albo gospodarz kliknął „Pomiń”. */
  onTimer(state: S, ctx: GameCtx): void;
  /** Ktoś wyszedł, wrócił albo został usunięty. */
  onPlayersChanged(state: S, ctx: GameCtx): void;
  /**
   * Na czyj ruch gra czeka i kto już go wykonał; Wodzirej zaczepia pozostałych.
   * Bez tej metody albo przy `null` nikogo nie pogania.
   */
  awaited?(state: S, ctx: GameCtx): { who: string[]; moved: string[] } | null;
  timer(state: S): { deadline: number; duration: number } | null;
  isDone(state: S): boolean;
  /** Surowe punkty; Room przelicza je na 0–100. */
  scores(state: S): Map<string, number>;
  screenView(state: S): NonNullable<ScreenState["view"]>;
  playerView(state: S, playerId: string): NonNullable<PlayerState["view"]>;
}
