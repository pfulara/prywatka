"use client";
import { GAME_IDS, GAMES, plural, type PublicPlayer, type ScreenState, type Team } from "@imprezownia/shared";
import { AnimatePresence, motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { GameResults } from "@/components/GameResults";
import { Paused } from "@/components/Paused";
import { Ranking } from "@/components/Ranking";
import { TEAM_BG, TeamControls, TeamsScreen } from "@/components/Teams";
import { AdultBadge, Button, ConfirmButton, TimeBar } from "@/components/ui";
import { Waiting } from "@/components/Waiting";
import { gameViews } from "@/games/registry";
import { useTimeLeft, useWakeLock } from "@/lib/hooks";
import { useNarrator } from "@/lib/narrator";
import { useScreen } from "@/lib/socket";

export default function ScreenPage() {
  const { state, status, offline, offset, error, control } = useScreen();
  const paused = !!state?.pausedAt;
  const left = useTimeLeft(state?.deadline ?? null, offset, state?.pausedAt);
  const narrator = useNarrator(state?.line ?? null, paused);
  const [problem, setProblem] = useState<string | null>(null);
  useWakeLock(!!state);

  const run = async (cmd: Parameters<typeof control>[0]) => setProblem(await control(cmd));
  // Zmiana kanału przy każdej zmianie tego, co widać.
  const aside = !!state && state.phase !== "lobby" && state.phase !== "teams";
  const channel = state ? `${state.phase}-${state.view?.round ?? 0}` : "start";

  return (
    <main className="tv tapeta flex h-dvh min-h-[540px] flex-col overflow-hidden text-krem">
      <div inert={paused} className="fornir relative mx-auto mt-5 flex min-h-0 w-[76rem] max-w-[97vw] flex-1 gap-5 rounded-t-3xl p-5 shadow-2xl">
        <section className="kineskop relative min-w-0 flex-1 overflow-hidden rounded-[3.5rem] px-12 py-8">
          {!state ? (
            <div className="grid h-full place-items-center">
              {status === "connecting" ? <Waiting /> : <Closed status={status} error={error} />}
            </div>
          ) : (
            <>
              <Picture state={state} left={left} volume={narrator.volume} />
              <div key={channel} aria-hidden className="snieg absolute inset-0 animate-static opacity-0" />
            </>
          )}
          {offline && state && (
            <p role="alert" className="absolute inset-x-0 top-0 z-10 bg-pomidor py-2 text-center text-xl font-bold text-papier">
              Zgubiony sygnał. Próbuję wrócić…
            </p>
          )}
        </section>

        <aside className="flex w-60 shrink-0 flex-col gap-3">
          <div className="rounded-2xl bg-noc/85 px-4 py-2.5 text-center">
            <p className="text-base font-bold">Kod pokoju</p>
            <p data-testid="code" className="font-display text-5xl tracking-wider text-musztarda">
              {state?.code ?? "····"}
            </p>
          </div>
          {state && <Panel state={state} run={run} />}
          {problem && <p role="alert" className="rounded-xl bg-pomidor p-3 text-base font-bold text-papier">{problem}</p>}
          {/* W trakcie gry dymek siedzi w panelu, żeby nie zasłaniać obrazu. */}
          <div className="relative min-h-0 flex-1">
            <div aria-hidden className="glosnik h-full rounded-2xl" />
            <AnimatePresence>
              {aside && state?.line && <Bubble key={state.line.id} text={state.line.text} aside />}
            </AnimatePresence>
          </div>
          <label className="flex items-center gap-3 rounded-2xl bg-noc/85 px-4 py-3 text-base font-bold">
            Głos
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={narrator.volume}
              onChange={(e) => narrator.setVolume(Number(e.target.value))}
              className="w-full min-w-0 accent-musztarda"
              aria-label="Głośność Wodzireja i muzyki"
            />
          </label>
        </aside>
      </div>

      <div inert={paused} className="cerata relative h-44 shrink-0 text-braz shadow-[0_-0.6rem_0_#5b3420]">
        {state && <Table state={state} onKick={(playerId) => run({ type: "kick", playerId })} />}
        <AnimatePresence>
          {!aside && state?.line && <Bubble key={state.line.id} text={state.line.text} />}
        </AnimatePresence>
      </div>
      {paused && <Paused big onResume={() => run({ type: "resume" })} />}
    </main>
  );
}

function Closed({ status, error }: { status: string; error: string | null }) {
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <p className="font-display text-4xl text-balance">
        {status === "expired" ? "Goście poszli, światło zgaszone." : (error ?? "Ten pokój jest zamknięty.")}
      </p>
      <Button tone="musztarda" onClick={() => location.reload()}>
        {status === "expired" ? "Otwórz nowy pokój" : "Spróbuj ponownie"}
      </Button>
    </div>
  );
}

function Picture({ state, left, volume }: { state: ScreenState; left: number; volume: number }) {
  if (state.phase === "lobby") return <Lobby state={state} />;
  if (state.phase === "teams") return <TeamsScreen state={state} />;
  if (state.phase === "intro") {
    const g = GAMES[state.gameId!];
    return (
      <div className="flex h-full flex-col justify-center gap-7">
        <h1 className="font-display text-8xl text-musztarda">
          {g.name}
          {g.adult && <AdultBadge className="ml-6 align-middle text-4xl" />}
        </h1>
        <ol className="flex flex-col gap-4 text-3xl leading-snug font-medium">
          {g.rules.map((r, i) => (
            <li key={r} className="flex animate-rise gap-5" style={{ animationDelay: `${0.3 + i * 0.35}s` }}>
              <span className="font-display text-musztarda">{i + 1}</span>
              {r}
            </li>
          ))}
        </ol>
        <TimeBar left={left} duration={state.duration} className="mt-4 bg-krem/15" />
      </div>
    );
  }
  if (state.phase === "results" || state.phase === "ranking")
    return (
      <div className="flex h-full flex-col justify-center gap-5">
        <h1 className="font-display text-5xl text-musztarda">
          {state.phase === "results" ? `Wyniki: ${GAMES[state.gameId!].name}` : "Ranking wieczoru"}
        </h1>
        {state.phase === "results" ? <GameResults state={state} /> : <Ranking state={state} />}
        <TimeBar left={left} duration={state.duration} className="bg-krem/15" />
      </div>
    );
  if (!state.view) return null;
  const { Screen } = gameViews[state.view.game];
  return <Screen view={state.view} state={state} left={left} volume={volume} />;
}

function Lobby({ state }: { state: ScreenState }) {
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    const { protocol, hostname, port, origin } = location;
    const lan = process.env.NEXT_PUBLIC_LAN_HOST;
    setOrigin(lan && hostname === "localhost" ? `${protocol}//${lan}:${port}` : origin);
  }, []);
  return (
    <div className="flex h-full items-center gap-12">
      <div className="min-w-0 flex-1">
        <h1 className="font-display text-7xl leading-[0.95]">Łapcie za telefony</h1>
        <div className="pasy my-7 h-5 w-64 rounded-full" />
        <p className="text-3xl leading-snug font-medium text-balance">
          Zeskanujcie kod albo wejdźcie na
          <b className="block break-all text-musztarda">{origin.replace(/^https?:\/\//, "")}</b>
          i wpiszcie <b className="font-display tracking-wider text-musztarda">{state.code}</b>.
        </p>
      </div>
      <div className="shrink-0 rotate-2 rounded-3xl bg-papier p-5 shadow-2xl">
        {origin && (
          <QRCodeSVG
            value={`${origin}/${state.code}`}
            level="M"
            bgColor="#fbf3e0"
            fgColor="#2e1a12"
            title={`Kod QR do pokoju ${state.code}`}
            className="size-72"
          />
        )}
      </div>
    </div>
  );
}

type Run = (cmd: Parameters<ReturnType<typeof useScreen>["control"]>[0]) => void;

/** Klawisze kanałów telewizora: jeden kanał to jedna gra. */
function Panel({ state, run }: { state: ScreenState; run: Run }) {
  const pause = (
    <Button tone="ciemny" onClick={() => run({ type: "pause" })}>
      Pauza
    </Button>
  );
  if (state.phase === "intro" || state.phase === "game")
    return (
      <div className="flex flex-col gap-4">
        <Button tone="musztarda" onClick={() => run({ type: "skip" })}>
          Pomiń
        </Button>
        {pause}
        <ConfirmButton tone="ciemny" confirmText="Na pewno?" onConfirm={() => run({ type: "lobby" })}>
          Zakończ grę
        </ConfirmButton>
      </div>
    );
  if (state.phase === "results" || state.phase === "ranking")
    return (
      <div className="flex flex-col gap-4">
        <Button tone="musztarda" onClick={() => run({ type: "skip" })}>
          {state.phase === "results" ? "Ranking wieczoru" : "Do poczekalni"}
        </Button>
        {pause}
      </div>
    );
  if (state.phase === "teams") return <TeamControls players={state.players} run={run} dark />;
  const present = state.players.filter((p) => p.connected).length;
  // Najmniejszy stół, przy którym odblokuje się kolejna gra.
  const next = Math.min(...GAME_IDS.map((id) => GAMES[id].minPlayers).filter((min) => min > present));
  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid grid-cols-2 gap-x-2.5 gap-y-1">
        {GAME_IDS.map((id) => {
          const g = GAMES[id];
          return (
            <Button
              key={id}
              className="relative min-w-0 px-2.5! py-1! text-left text-[0.95rem]! leading-[1.1]! last:odd:col-span-2"
              disabled={g.minPlayers > present}
              onClick={() => run({ type: "start", gameId: id })}
            >
              {g.name} {g.adult && <AdultBadge className="absolute top-1.5 right-2 px-1! py-0! text-xs" />}
            </Button>
          );
        })}
      </div>
      {Number.isFinite(next) && (
        <p className="text-sm leading-tight font-bold">
          {present < 2 ? "Gramy od 2 osób." : `Więcej gier od ${next} osób.`}
        </p>
      )}
    </div>
  );
}

function Table({ state, onKick }: { state: ScreenState; onKick: (id: string) => void }) {
  const answered = new Set(state.view?.answeredIds);
  if (!state.players.length)
    return (
      <p className="mx-auto mt-14 w-fit rounded-full bg-papier px-8 py-3 text-2xl font-bold">
        Stół nakryty, brakuje tylko gości.
      </p>
    );
  return (
    <ul className="flex h-full items-end justify-center gap-[0.6rem] px-6 pb-3">
      <AnimatePresence>
        {state.players.map((p) => (
          <Seat
            key={p.id}
            p={p}
            team={state.gameId && GAMES[state.gameId].teams ? p.team : null}
            ready={!!state.view && state.view.phase !== "reveal" && answered.has(p.id)}
            score={
              state.view
                ? (state.view.scores[p.id] ?? 0)
                : state.phase === "results"
                  ? (state.results?.find((r) => r.playerId === p.id)?.raw ?? 0)
                  : p.score
            }
            onKick={() => onKick(p.id)}
          />
        ))}
      </AnimatePresence>
    </ul>
  );
}

interface SeatProps {
  p: PublicPlayer;
  team: Team | null;
  ready: boolean;
  score: number;
  onKick: () => void;
}

function Seat({ p, team, ready, score, onKick }: SeatProps) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <motion.li
      layout
      initial={{ y: 140 }}
      animate={{ y: 0, opacity: p.connected ? 1 : 0.45 }}
      exit={{ y: 160 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className="relative w-28 min-w-0 shrink"
    >
      <button
        type="button"
        onClick={() => (armed ? onKick() : setArmed(true))}
        aria-label={armed ? `Potwierdź usunięcie: ${p.name}` : `Usuń gracza: ${p.name}`}
        className="block w-full"
      >
        <Avatar id={p.avatar} sad={!p.connected} className={`mx-auto w-[88%] transition ${ready ? "-translate-y-2" : ""}`} />
        <span className={`relative -mt-2 block rounded-xl ${team === null ? "bg-braz" : TEAM_BG[team]} px-1.5 py-1 text-center text-krem`}>
          <span className="block truncate text-base leading-tight font-bold">
            {armed ? "Usunąć?" : p.name}
          </span>
          <span className={`block font-display text-lg leading-tight tabular-nums ${team === null ? "text-musztarda" : "text-papier"}`}>
            {ready ? "gotowe" : p.connected ? score : "brak sygnału"}
          </span>
        </span>
      </button>
    </motion.li>
  );
}

function Bubble({ text, aside }: { text: string; aside?: boolean }) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShown(false), 3500 + text.length * 60);
    return () => clearTimeout(t);
  }, [text]);
  if (!shown) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0 }}
      role="status"
      className={`absolute z-20 border-4 border-braz bg-papier leading-snug font-bold text-braz shadow-xl ${
        aside
          ? "inset-x-0 bottom-0 rounded-2xl rounded-br-none px-3 py-2 text-lg"
          : "bottom-[calc(100%-0.5rem)] left-8 flex max-w-[58rem] items-center gap-4 rounded-3xl rounded-bl-none px-6 py-3 text-xl"
      }`}
    >
      <span className={`font-display text-pomidor ${aside ? "block" : "shrink-0"}`}>Wodzirej</span>
      {text}
    </motion.div>
  );
}
