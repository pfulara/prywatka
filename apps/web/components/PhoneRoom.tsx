"use client";
import {
  AVATARS,
  ERROR_TEXT,
  GAME_IDS,
  GAMES,
  NAME_MAX,
  plural,
  type AvatarId,
  type Control,
  type PlayerState,
} from "@imprezownia/shared";
import { useState } from "react";
import { gameViews } from "@/games/registry";
import { useTimeLeft, useWakeLock } from "@/lib/hooks";
import { usePlayer } from "@/lib/socket";
import { storage } from "@/lib/storage";
import { Avatar } from "./Avatar";
import { Paused } from "./Paused";
import { RoomForm } from "./RoomForm";
import { TeamControls, TeamPicker } from "./Teams";
import { AdultBadge, Button, ConfirmButton, TimeBar } from "./ui";
import { Waiting } from "./Waiting";

export function PhoneRoom({ code }: { code: string }) {
  const { status, state, offline, offset, error, join, act, control, takenAvatars } = usePlayer(code);
  const left = useTimeLeft(state?.deadline ?? null, offset, state?.pausedAt);
  useWakeLock(status === "live");
  const paused = status === "live" && !!state?.pausedAt;

  return (
    <>
      <main inert={paused} className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {offline && status !== "connecting" && (
          <p role="alert" className="mb-3 rounded-xl bg-pomidor px-4 py-2 text-center font-bold text-papier">
            Zgubiony sygnał. Próbuję wrócić…
          </p>
        )}
        {status === "live" && state ? (
          <Live state={state} left={left} act={act} control={control} />
        ) : status === "join" ? (
          <JoinForm code={code} join={join} taken={takenAvatars} />
        ) : status === "connecting" || status === "live" ? (
          <div className="grid flex-1 place-items-center">
            <Waiting />
          </div>
        ) : (
          <Gone status={status} error={error} code={code} />
        )}
      </main>
      {paused && <PausedPhone state={state!} control={control} />}
    </>
  );
}

/** Wznowić może tylko gospodarz, tak jak pauzę może włączyć tylko on. */
function PausedPhone({ state, control }: { state: PlayerState; control: (c: Control) => Promise<string | null> }) {
  const host = state.players.find((p) => p.id === state.me)?.isHost;
  return <Paused onResume={host ? () => void control({ type: "resume" }) : undefined} />;
}

function Gone({ status, error, code }: { status: string; error: string | null; code: string }) {
  const text: Record<string, string> = {
    "no-room": ERROR_TEXT["no-room"],
    kicked: "Gospodarz zwolnił Twoje krzesło.",
    expired: "Goście poszli, światło zgaszone.",
    replaced: "Grasz już w innej karcie tego telefonu.",
  };
  return (
    <div className="flex flex-1 flex-col justify-center gap-7">
      <p className="font-display text-4xl leading-tight text-balance">{text[status] ?? error ?? "Coś poszło nie tak."}</p>
      {status === "replaced" || status === "error" ? (
        <Button onClick={() => location.reload()}>
          {status === "replaced" ? "Graj w tej karcie" : "Spróbuj ponownie"}
        </Button>
      ) : (
        <RoomForm initial={status === "kicked" ? code : ""} />
      )}
    </div>
  );
}

const NAME_KEY = "imprezownia:ksywka";
const AVATAR_KEY = "imprezownia:postac";

interface JoinProps {
  code: string;
  join: (n: string, a: AvatarId) => Promise<string | null>;
  taken: AvatarId[];
}

/** Ostatnio używana postać, a jeśli ktoś już nią siedzi, losowa z wolnych. */
function suggestAvatar(taken: AvatarId[]): AvatarId {
  const free = AVATARS.filter((a) => !taken.includes(a.id));
  const pool = free.length ? free : AVATARS;
  const last = pool.find((a) => a.id === storage.get(AVATAR_KEY));
  return (last ?? pool[Math.floor(Math.random() * pool.length)]!).id;
}

function JoinForm({ code, join, taken }: JoinProps) {
  // Ten widok powstaje dopiero po połączeniu, więc zawsze w przeglądarce.
  const [name, setName] = useState(() => storage.get(NAME_KEY) ?? "");
  const [picked, setPicked] = useState<AvatarId>(() => suggestAvatar(taken));
  // Gdy ktoś zajmie wybraną postać, podsuwamy pierwszą wolną.
  const avatar = taken.includes(picked) ? (AVATARS.find((a) => !taken.includes(a.id))?.id ?? picked) : picked;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-1 flex-col gap-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const problem = await join(name, avatar);
        setBusy(false);
        setError(problem);
        if (!problem) {
          storage.set(NAME_KEY, name.trim());
          storage.set(AVATAR_KEY, avatar);
        }
      }}
    >
      <h1 className="font-display text-4xl">Pokój {code}</h1>
      <div>
        <label htmlFor="ksywka" className="mb-2 block text-lg font-bold">
          Twoja ksywka
        </label>
        <input
          id="ksywka"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={NAME_MAX}
          autoComplete="nickname"
          enterKeyHint="go"
          className="w-full rounded-2xl border-3 border-braz bg-papier px-4 py-3 text-2xl font-bold"
        />
      </div>
      <fieldset>
        <legend className="mb-2 text-lg font-bold">Kim siadasz do stołu?</legend>
        <div className="grid grid-cols-4 gap-2.5">
          {AVATARS.map((a) => {
            const busy = taken.includes(a.id);
            return (
              <label key={a.id} className={`relative ${busy ? "cursor-not-allowed" : "cursor-pointer"}`}>
                <input
                  type="radio"
                  name="postac"
                  value={a.id}
                  checked={avatar === a.id}
                  disabled={busy}
                  onChange={() => setPicked(a.id)}
                  className="peer sr-only"
                />
                <Avatar
                  id={a.id}
                  className={`rounded-[30%] transition peer-checked:scale-105 peer-checked:opacity-100 peer-checked:ring-4 peer-checked:ring-braz peer-focus-visible:ring-4 peer-focus-visible:ring-morski ${busy ? "opacity-20 grayscale" : "opacity-70"}`}
                />
                {busy && (
                  <span aria-hidden className="absolute inset-x-0 top-1/2 -translate-y-1/2 -rotate-12 rounded-md bg-braz py-0.5 text-center text-xs font-bold text-krem">
                    zajęta
                  </span>
                )}
                <span className="sr-only">{busy ? `${a.name}, zajęta` : a.name}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-auto">
        {error && <p role="alert" className="mb-3 text-center font-bold text-[#a32c18]">{error}</p>}
        <Button type="submit" disabled={busy || !name.trim()} className="w-full text-xl">
          Siadam do stołu
        </Button>
      </div>
    </form>
  );
}

interface LiveProps {
  state: PlayerState;
  left: number;
  act: (a: unknown) => Promise<string | null>;
  control: (c: Control) => Promise<string | null>;
}

function Live({ state, left, act, control }: LiveProps) {
  const [problem, setProblem] = useState<string | null>(null);
  const me = state.players.find((p) => p.id === state.me);
  if (!me) return null;
  const run = async (c: Control) => setProblem(await control(c));
  const running = state.phase === "intro" || state.phase === "game";
  const summary = state.phase === "results" || state.phase === "ranking";
  const Phone = state.view && gameViews[state.view.game].Phone;

  return (
    <>
      <header className="mb-4 flex items-center gap-3">
        <Avatar id={me.avatar} className="w-12" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-xl font-bold">{me.name}</p>
          <p className="font-medium">{plural(me.score, "punkt", "punkty", "punktów")} w rankingu</p>
        </div>
        <span className="font-display text-xl tracking-wider">{state.code}</span>
      </header>
      {(running || summary) && state.duration && <TimeBar left={left} duration={state.duration} className="mb-4" />}

      {Phone ? (
        <Phone view={state.view!} state={state} left={left} act={act} />
      ) : state.phase === "teams" ? (
        <TeamPicker players={state.players} me={state.me} act={act} />
      ) : (
        <Between state={state} />
      )}

      {me.isHost && (
        <section aria-label="Sterowanie gospodarza" className="mt-5 border-t-3 border-braz/15 pt-5">
          {running ? (
            <div className="flex flex-wrap gap-3">
              <Button tone="cichy" className="w-full" onClick={() => run({ type: "pause" })}>
                Pauza
              </Button>
              {/* Tu gospodarz ma własne przyciski do każdego kroku. */}
              {state.view?.game !== "szpieg" && !(state.view?.game === "slowozaslowo" && state.view.phase === "play") && (
                <Button tone="cichy" className="flex-1" onClick={() => run({ type: "skip" })}>
                  Pomiń
                </Button>
              )}
              <ConfirmButton tone="cichy" className="flex-1" confirmText="Na pewno?" onConfirm={() => run({ type: "lobby" })}>
                Zakończ grę
              </ConfirmButton>
            </div>
          ) : summary ? (
            <div className="flex gap-3">
              <Button tone="cichy" className="flex-1" onClick={() => run({ type: "pause" })}>
                Pauza
              </Button>
              <Button tone="cichy" className="flex-1" onClick={() => run({ type: "skip" })}>
                {state.phase === "results" ? "Ranking wieczoru" : "Do poczekalni"}
              </Button>
            </div>
          ) : state.phase === "teams" ? (
            <TeamControls players={state.players} run={run} />
          ) : (
            <HostMenu state={state} run={run} />
          )}
          {problem && <p role="alert" className="mt-3 text-center font-bold text-[#a32c18]">{problem}</p>}
        </section>
      )}
    </>
  );
}

function Between({ state }: { state: PlayerState }) {
  const mine = state.results?.find((r) => r.playerId === state.me);
  const host = state.players.find((p) => p.isHost);
  const me = state.players.find((p) => p.id === state.me);
  const place = 1 + state.players.filter((p) => p.score > (me?.score ?? 0)).length;
  const text =
    state.phase === "intro"
      ? [GAMES[state.gameId!].name, "Zasady są na telewizorze. Za chwilę start!"]
      : state.phase === "results" && mine
        ? [`${mine.place}. miejsce`, `${GAMES[state.gameId!].name}: ${plural(mine.raw, "punkt", "punkty", "punktów")}.`]
        : state.phase === "ranking"
          ? [
              `${place}. miejsce wieczoru`,
              `Za tę grę +${plural(mine?.points ?? 0, "punkt", "punkty", "punktów")}, razem ${me?.score ?? 0}.`,
            ]
        : [
            "Siedzisz przy stole",
            host?.id === state.me
              ? "Masz pilota gospodarza. Wybierz grę, gdy wszyscy dołączą."
              : `Grę wybiera ${host?.name ?? "gospodarz"}. Patrz na telewizor.`,
          ];
  return (
    <div className="flex flex-1 flex-col justify-center gap-3" role="status">
      <p className="font-display text-5xl leading-none text-balance text-pomidor">{text[0]}</p>
      <p className="text-xl leading-snug font-medium text-pretty">{text[1]}</p>
    </div>
  );
}

function HostMenu({ state, run }: { state: PlayerState; run: (c: Control) => void }) {
  const present = state.players.filter((p) => p.connected).length;
  const others = state.players.filter((p) => p.id !== state.me);
  return (
    <div className="flex flex-col gap-4">
      {GAME_IDS.map((id) => {
        const { name, pitch, minutes, adult, minPlayers } = GAMES[id];
        const missing = minPlayers - present;
        return (
          <div key={id}>
            <Button
              className="flex w-full items-baseline justify-between gap-3 px-4! py-2.5! text-left"
              aria-label={`${missing > 0 ? `Brakuje ${missing}` : "Zagrajmy"}: ${name}${adult ? " 18+" : ""}`}
              disabled={missing > 0}
              onClick={() => run({ type: "start", gameId: id })}
            >
              <span>
                {name}
                {adult && <AdultBadge className="ml-2 text-sm" />}
              </span>
              <span className="shrink-0 text-sm font-medium">{missing > 0 ? `brakuje ${missing}` : minutes}</span>
            </Button>
            <p className="mt-2 px-1 text-sm leading-snug font-medium">{pitch}</p>
          </div>
        );
      })}
      {others.length > 0 && (
        <details>
          <summary className="cursor-pointer py-1 font-bold">Goście przy stole ({others.length})</summary>
          <ul className="mt-2 flex flex-col gap-3">
            {others.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <Avatar id={p.avatar} className="w-10" />
                <span className="min-w-0 flex-1 truncate text-lg font-bold">{p.name}</span>
                <ConfirmButton
                  tone="cichy"
                  className="px-4 py-2 text-base"
                  confirmText="Na pewno?"
                  onConfirm={() => run({ type: "kick", playerId: p.id })}
                >
                  Usuń
                </ConfirmButton>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
