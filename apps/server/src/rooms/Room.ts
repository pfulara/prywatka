import { randomBytes } from "node:crypto";
import {
  GAMES,
  MAX_PLAYERS,
  normalizeAnswer,
  smallerTeam,
  teamAction,
  TEAMS,
  teamsReady,
  type AvatarId,
  type Control,
  type ErrorCode,
  type GameId,
  type NarratorLine,
  type PlayerState,
  type ResultRow,
  type RoomState,
  type ScreenState,
  type Team,
} from "@imprezownia/shared";
import { shuffle } from "../games/pick";
import { registry } from "../games/registry";
import type { GameCtx } from "../games/types";
import { createNarrator, type LineKind, type Narrator } from "./narrator";

export const INTRO_MS = 9_000;
export const RESULTS_MS = 12_000;
export const RANKING_MS = 12_000;
/** Fazy, które mierzy sam pokój; w grze zegar należy do niej. */
const ROOM_MS = { intro: INTRO_MS, results: RESULTS_MS, ranking: RANKING_MS };
/** Pauza ma sens tylko tam, gdzie coś odlicza. */
const PAUSABLE = new Set<RoomState["phase"]>(["intro", "game", "results", "ranking"]);
/** W pauzie wolno ją zdjąć, zakończyć grę albo usunąć gościa. */
const WHILE_PAUSED = new Set<Control["type"]>(["resume", "lobby", "kick"]);
/** W tych fazach gra pokazuje wynik rundy i Wodzirej może go skomentować. */
const ROUND_END = new Set(["reveal", "recap", "result"]);
/** Po takiej części czasu Wodzirej zaczepia tych, którzy zwlekają; drugi raz tylko w długich fazach. */
const NUDGE_AT = [0.55, 0.8];
const LONG_PHASE_MS = 45_000;

interface Player {
  id: string;
  token: string;
  name: string;
  avatar: AvatarId;
  connected: boolean;
  score: number;
  team: Team | null;
}

export const newToken = () => randomBytes(18).toString("base64url");

export function rankResults(ids: string[], raw: Map<string, number>): ResultRow[] {
  const best = Math.max(0, ...ids.map((id) => raw.get(id) ?? 0));
  const rows = ids
    .map((playerId) => ({ playerId, raw: raw.get(playerId) ?? 0 }))
    .sort((a, b) => b.raw - a.raw);
  return rows.map((r) => ({
    ...r,
    // W Szpiegu można zejść poniżej zera, ale ranking wieczoru tylko rośnie.
    points: best > 0 ? Math.round((Math.max(0, r.raw) / best) * 100) : 0,
    place: 1 + rows.filter((x) => x.raw > r.raw).length,
  }));
}

export class Room {
  readonly screenToken = newToken();
  lastActivity = Date.now();
  private players: Player[] = [];
  private phase: RoomState["phase"] = "lobby";
  private gameId: GameId | null = null;
  private game: unknown = null;
  private deadline = 0;
  private pausedAt: number | null = null;
  /** Runda i faza, które Wodzirej już widział, oraz punkty sprzed bieżącej rundy. */
  private beat: { round: number; phase: string } | null = null;
  private before = new Map<string, number>();
  private results: ResultRow[] | null = null;
  private line: NarratorLine | null = null;
  private lineCount = 0;
  private lastTeased: string | null = null;
  private lastNudged: string | null = null;
  private used = new Map<GameId, Set<string>>();
  private timeout: NodeJS.Timeout | null = null;
  private nudgeTimeout: NodeJS.Timeout | null = null;
  private readonly narrate: Narrator;

  constructor(
    readonly code: string,
    /** Wywoływane po każdej zmianie stanu. */
    private readonly onChange: (room: Room, screenOnly: boolean) => void,
    private readonly random: () => number = Math.random,
  ) {
    this.narrate = createNarrator(random);
    this.say("open");
  }

  // --- gracze ---

  join(name: string, avatar: AvatarId): { player: Player } | { error: ErrorCode } {
    if (this.players.length >= MAX_PLAYERS) return { error: "full" };
    // „Ola” i „ola” brzmią tak samo; przy samych emoji porównujemy dosłownie.
    const key = (s: string) => normalizeAnswer(s) || s;
    if (this.players.some((p) => key(p.name) === key(name))) return { error: "name-taken" };
    // Postać rozpoznaje się na ekranie, więc każda siedzi przy stole tylko raz.
    if (this.players.some((p) => p.avatar === avatar)) return { error: "avatar-taken" };
    const player: Player = {
      id: randomBytes(6).toString("base64url"),
      token: newToken(),
      name,
      avatar,
      connected: true,
      score: 0,
      team: null,
    };
    this.players.push(player);
    if (this.phase === "lobby") this.say("joined", player);
    this.playersChanged();
    return { player };
  }

  /** Obecni gracze od wybrania gry do powrotu do poczekalni; w poczekalni nikt nie gra. */
  get playing(): number {
    return this.gameId ? this.players.filter((p) => p.connected).length : 0;
  }

  get takenAvatars(): AvatarId[] {
    return this.players.map((p) => p.avatar);
  }

  findByToken(token: string): Player | undefined {
    return this.players.find((p) => p.token === token);
  }

  setConnected(playerId: string, connected: boolean) {
    const p = this.players.find((x) => x.id === playerId);
    if (!p || p.connected === connected) return;
    p.connected = connected;
    if (connected && this.phase === "lobby") this.say("returned", p);
    this.playersChanged();
  }

  /** Gospodarzem jest pierwszy obecny gracz, więc jego wyjście nie blokuje zabawy. */
  get hostId(): string | null {
    return (this.players.find((p) => p.connected) ?? this.players[0])?.id ?? null;
  }

  private get inTeamGame() {
    return !!this.gameId && !!GAMES[this.gameId].teams;
  }

  /** Niezdecydowani i spóźnieni trafiają do mniejszej drużyny. */
  private fillTeams() {
    for (const p of this.players) p.team ??= smallerTeam(this.players);
  }

  private playersChanged() {
    if (this.inTeamGame && (this.phase === "intro" || this.phase === "game")) this.fillTeams();
    // W pauzie gra nie może ruszyć dalej; nadrobi to przy wznowieniu.
    if (this.phase === "game" && !this.pausedAt) registry[this.gameId!].onPlayersChanged(this.game, this.ctx());
    this.advance();
  }

  // --- przebieg ---

  control(cmd: Control): ErrorCode | null {
    if (this.pausedAt && !WHILE_PAUSED.has(cmd.type)) return "not-allowed";
    switch (cmd.type) {
      case "start": {
        if (this.phase === "intro" || this.phase === "game") return "not-allowed";
        const present = this.players.filter((p) => p.connected).length;
        if (present < GAMES[cmd.gameId].minPlayers) return "not-allowed";
        this.gameId = cmd.gameId;
        this.results = null;
        if (this.inTeamGame) {
          this.phase = "teams";
          this.say("teams");
        } else this.startIntro();
        break;
      }
      case "shuffle-teams": {
        if (this.phase !== "teams") return "not-allowed";
        for (const p of this.players) p.team = null;
        for (const p of shuffle(this.players.filter((p) => p.connected), this.random))
          p.team = smallerTeam(this.players);
        break;
      }
      case "begin":
        if (this.phase !== "teams" || !teamsReady(this.players)) return "not-allowed";
        this.fillTeams();
        this.startIntro();
        break;
      case "skip":
        if (this.phase === "lobby" || this.phase === "teams") return "not-allowed";
        this.tick();
        return null;
      case "pause":
        if (this.pausedAt || !PAUSABLE.has(this.phase)) return "not-allowed";
        this.pausedAt = Date.now();
        break;
      case "resume":
        if (!this.pausedAt) return "not-allowed";
        this.resume();
        break;
      case "lobby":
        this.toLobby();
        break;
      case "kick": {
        if (!this.players.some((p) => p.id === cmd.playerId)) return "bad-request";
        this.players = this.players.filter((p) => p.id !== cmd.playerId);
        this.results = this.results?.filter((r) => r.playerId !== cmd.playerId) ?? null;
        this.playersChanged();
        return null;
      }
    }
    this.advance();
    return null;
  }

  private startIntro() {
    this.enter("intro");
    this.say("intro");
  }

  private enter(phase: keyof typeof ROOM_MS) {
    this.phase = phase;
    this.deadline = Date.now() + ROOM_MS[phase];
  }

  /** Wszystkie terminy przesuwają się o czas pauzy, więc nikt nie traci ani sekundy. */
  private resume() {
    const ms = Date.now() - this.pausedAt!;
    this.pausedAt = null;
    this.deadline += ms;
    // Każda gra trzyma termin bieżącej fazy w polu `deadline`.
    const game = this.game as { deadline?: unknown } | null;
    if (game && typeof game.deadline === "number" && game.deadline > 0) game.deadline += ms;
    if (this.phase === "game") registry[this.gameId!].onPlayersChanged(this.game, this.ctx());
  }

  private toLobby() {
    this.pausedAt = null;
    this.phase = "lobby";
    this.gameId = null;
    this.game = null;
    this.results = null;
    this.say("back");
  }

  action(playerId: string, action: unknown): ErrorCode | null {
    if (this.phase === "teams") {
      const picked = teamAction.safeParse(action);
      const player = this.players.find((p) => p.id === playerId);
      if (!picked.success || !player) return "not-allowed";
      player.team = picked.data.team;
      this.advance();
      return null;
    }
    if (this.phase !== "game" || this.pausedAt) return "not-allowed";
    const result = registry[this.gameId!].onAction(this.game, playerId, action, this.ctx());
    if (!result) return "not-allowed";
    this.advance(result === "screen");
    return null;
  }

  /** Minął termin bieżącej fazy albo ktoś ją pominął. */
  private tick() {
    const mod = registry[this.gameId!];
    if (this.phase === "intro") {
      this.phase = "game";
      this.line = null;
      this.beat = null;
      this.before = new Map();
      this.game = mod.init(this.ctx());
    } else if (this.phase === "game") {
      mod.onTimer(this.game, this.ctx());
    } else if (this.phase === "results") {
      this.enter("ranking");
      this.sayRanking();
    } else if (this.phase === "ranking") {
      this.toLobby();
    }
    this.advance();
  }

  private advance(screenOnly = false) {
    this.lastActivity = Date.now();
    if (this.phase === "game" && registry[this.gameId!].isDone(this.game)) this.finish();
    else if (this.phase === "game" && !screenOnly) this.comment();
    this.schedule();
    this.onChange(this, screenOnly);
  }

  private finish() {
    const raw = registry[this.gameId!].scores(this.game);
    this.results = rankResults(this.players.map((p) => p.id), raw);
    for (const r of this.results) {
      const p = this.players.find((x) => x.id === r.playerId);
      if (p) p.score += r.points;
    }
    this.enter("results");
    this.game = null;
    this.sayResults(this.results);
  }

  private timer(): { deadline: number; duration: number } | null {
    if (this.phase === "lobby" || this.phase === "teams") return null;
    if (this.phase === "game") return registry[this.gameId!].timer(this.game);
    return { deadline: this.deadline, duration: ROOM_MS[this.phase] };
  }

  private schedule() {
    if (this.timeout) clearTimeout(this.timeout);
    const t = this.pausedAt ? null : this.timer();
    this.timeout = t ? setTimeout(() => this.tick(), Math.max(0, t.deadline - Date.now())) : null;
    this.scheduleNudge();
  }

  /** Chwile zaczepek wynikają z terminu fazy, więc pauza przesuwa je razem z nim. */
  private scheduleNudge() {
    if (this.nudgeTimeout) clearTimeout(this.nudgeTimeout);
    this.nudgeTimeout = null;
    if (this.phase !== "game" || this.pausedAt || !registry[this.gameId!].awaited) return;
    const t = this.timer();
    if (!t) return;
    const now = Date.now();
    const at = NUDGE_AT.slice(0, t.duration >= LONG_PHASE_MS ? 2 : 1)
      .map((share) => t.deadline - t.duration * (1 - share))
      // Zegar Node potrafi zadzwonić odrobinę za wcześnie; zapas chroni przed powtórką.
      .find((time) => time > now + 50);
    if (at === undefined) return;
    this.nudgeTimeout = setTimeout(() => {
      this.nudge();
      this.scheduleNudge();
    }, at - now);
  }

  dispose() {
    if (this.timeout) clearTimeout(this.timeout);
    this.timeout = null;
    if (this.nudgeTimeout) clearTimeout(this.nudgeTimeout);
    this.nudgeTimeout = null;
  }

  private ctx(): GameCtx {
    // Obie gry losują z tych samych haseł, więc dzielą też listę użytych.
    const pool = this.gameId === "slowozaslowo" ? "anislowa" : this.gameId!;
    let used = this.used.get(pool);
    if (!used) this.used.set(pool, (used = new Set()));
    return {
      now: Date.now(),
      players: this.players.map(({ id, connected, team }) => ({ id, connected, team })),
      hostId: this.hostId,
      random: this.random,
      used,
    };
  }

  // --- wodzirej ---

  private setLine(text: string) {
    this.line = { id: ++this.lineCount, text };
  }

  private say(kind: LineKind, who?: Player) {
    this.setLine(this.narrate(kind, { a: who?.name, game: this.gameId }));
  }

  /** Komentarz do rundy: pada raz, gdy gra pokazuje jej wynik albo zaczyna półmetek lub finał. */
  private comment() {
    // Przy piosenkach głos Wodzireja zagłuszałby muzykę.
    if (this.gameId === "melodia") return;
    const mod = registry[this.gameId!];
    const view = mod.screenView(this.game)!;
    const seen = this.beat;
    if (seen?.round === view.round && seen.phase === view.phase) return;
    this.beat = { round: view.round, phase: view.phase };
    const now = mod.scores(this.game);
    if (ROUND_END.has(view.phase)) return this.sayRound(now);
    if (seen && seen.round === view.round) return;
    this.line = null;
    this.before = new Map(now);
    const rounds = "rounds" in view ? view.rounds : 0;
    if (rounds < 3) return;
    if (view.round === rounds - 1) this.say("lastRound");
    else if (view.round === Math.floor(rounds / 2)) this.say("half");
  }

  private sayRound(now: Map<string, number>) {
    // Tu punkty doliczają się dopiero po ewentualnym łączeniu odpowiedzi.
    if (this.gameId === "jednymglosem") return this.say("chatter");
    const gains = this.players.map((p) => ({
      p,
      gain: (now.get(p.id) ?? 0) - (this.before.get(p.id) ?? 0),
    }));
    const lucky = gains.filter((x) => x.gain > 0);
    if (!lucky.length) return this.say("nobody");
    if (this.inTeamGame) {
      const team = lucky[0]!.p.team;
      if (team === null || lucky.some((x) => x.p.team !== team)) return this.say("some");
      return this.setLine(this.narrate("teamRound", { a: TEAMS[team].name }));
    }
    const leader = this.leader((p) => now.get(p.id) ?? 0);
    const previous = this.leader((p) => this.before.get(p.id) ?? 0);
    if (leader && previous && leader !== previous) return this.say("leader", leader);
    if (lucky.length === 1) return this.say("solo", lucky[0]!.p);
    const most = Math.max(...lucky.map((x) => x.gain));
    const best = lucky.filter((x) => x.gain === most);
    if (best.length === 1) return this.say("best", best[0]!.p);
    this.say(lucky.length === this.players.filter((p) => p.connected).length ? "everyone" : "some");
  }

  /** Zaczepia tych, na których czeka gra; po imieniu tylko wtedy, gdy została jedna osoba. */
  private nudge() {
    const awaited = registry[this.gameId!].awaited?.(this.game, this.ctx());
    if (!awaited) return;
    const here = this.players.filter((p) => p.connected && awaited.who.includes(p.id));
    const idle = here.filter((p) => !awaited.moved.includes(p.id));
    if (!idle.length) return;
    if (idle.length > 1) this.say(idle.length === here.length ? "silence" : "stragglers");
    else {
      const [slow] = idle;
      // Dwa razy z rzędu ta sama osoba to już nie żart, tylko dokuczanie.
      if (slow!.id === this.lastNudged) {
        this.lastNudged = null;
        return;
      }
      this.lastNudged = slow!.id;
      this.say("slow", slow);
    }
    // Kwestie pokazuje i czyta tylko telewizor.
    this.onChange(this, true);
  }

  /** Jedyna osoba z najwyższym, dodatnim wynikiem; przy remisie nikt. */
  private leader(score: (p: Player) => number): Player | null {
    const top = Math.max(0, ...this.players.map(score));
    const best = this.players.filter((p) => score(p) === top);
    return top > 0 && best.length === 1 ? best[0]! : null;
  }

  private sayRanking() {
    const leader = this.leader((p) => p.score);
    if (leader) this.say("evening", leader);
    else if (this.players.some((p) => p.score > 0)) this.say("eveningTie");
    else this.line = null;
  }

  private sayResults(rows: ResultRow[]) {
    const player = (id: string) => this.players.find((p) => p.id === id);
    const top = rows.filter((r) => r.place === 1);
    if (!top.length) return;
    if (this.inTeamGame) {
      const teams = new Set(top.map((r) => player(r.playerId)?.team));
      const [team] = teams;
      if (teams.size === 1 && team != null)
        this.setLine(this.narrate("teamWinner", { a: TEAMS[team].name }));
      else this.say("tie");
      return;
    }
    const parts = [
      top.length > 1 ? this.narrate("tie") : this.narrate("winner", { a: player(top[0]!.playerId)?.name }),
    ];
    const last = rows.at(-1)!;
    const lastIsAlone = rows.filter((r) => r.place === last.place).length === 1;
    if (rows.length > 2 && lastIsAlone && last.playerId !== this.lastTeased) {
      parts.push(this.narrate("last", { a: player(last.playerId)?.name }));
      this.lastTeased = last.playerId;
    } else {
      this.lastTeased = null;
    }
    this.setLine(parts.join(" "));
  }

  // --- widoki ---

  private base(): RoomState {
    const host = this.hostId;
    const t = this.timer();
    return {
      code: this.code,
      phase: this.phase,
      players: this.players.map(({ id, name, avatar, connected, score, team }) => ({
        id,
        name,
        avatar,
        connected,
        score,
        team,
        isHost: id === host,
      })),
      gameId: this.gameId,
      deadline: t?.deadline ?? null,
      duration: t?.duration ?? null,
      pausedAt: this.pausedAt,
      serverNow: Date.now(),
      results: this.results,
      line: this.line,
    };
  }

  screenState(): ScreenState {
    const view = this.phase === "game" ? registry[this.gameId!].screenView(this.game) : null;
    return { ...this.base(), role: "screen", view };
  }

  playerState(playerId: string): PlayerState {
    const view =
      this.phase === "game" ? registry[this.gameId!].playerView(this.game, playerId) : null;
    return { ...this.base(), role: "player", me: playerId, view };
  }
}
