"use client";
import { AVATARS, formatSeconds, STROOP_MS, TAP_MS, TARGET_MS, type RefleksBoard, type RefleksId } from "@imprezownia/shared";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { Avatar } from "@/components/Avatar";
import { Shape } from "@/components/ui";

/** Czas mierzy telefon, więc opóźnienie sieci nie zmienia wyniku. */
interface EventProps {
  board: RefleksBoard;
  /** Wywoływane raz; null to falstart. */
  done: (value: number | null) => void;
}

const BIG =
  "flex flex-1 min-h-72 w-full flex-col items-center justify-center gap-3 rounded-[3rem] font-display text-papier touch-none";
const buzz = (ms: number) => navigator.vibrate?.(ms);

function Zielone({ board, done }: EventProps) {
  const [go, setGo] = useState(false);
  const lit = useRef(0);
  useEffect(() => {
    const t = setTimeout(() => setGo(true), board.delay);
    return () => clearTimeout(t);
  }, [board.delay]);
  useEffect(() => {
    // Liczymy od klatki, w której zielone naprawdę widać.
    if (go) requestAnimationFrame((now) => (lit.current = now));
  }, [go]);
  return (
    <button
      type="button"
      className={`${BIG} text-6xl ${go ? "bg-[#2f9e44]" : "bg-pomidor"}`}
      onPointerDown={() => {
        const ms = lit.current ? Math.round(performance.now() - lit.current) : 0;
        // Szybciej się nie da, więc to był strzał w ciemno.
        done(ms < 80 ? null : ms);
      }}
    >
      {go ? "Teraz!" : "Czekaj…"}
    </button>
  );
}

function Piec({ done }: EventProps) {
  const [start, setStart] = useState(0);
  const [now, setNow] = useState(0);
  const running = start > 0;
  const elapsed = now - start;
  useEffect(() => {
    if (!running) return;
    let frame = requestAnimationFrame(function tick(t) {
      setNow(t);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [running, start]);
  return (
    <button
      type="button"
      className={`${BIG} ${running ? "bg-pomidor" : "bg-morski"}`}
      onPointerDown={() => {
        const t = performance.now();
        if (!running) {
          setNow(t);
          setStart(t);
        } else if (t - start > 300) done(Math.round(t - start));
      }}
    >
      <span className="text-6xl">{running ? "Stop" : "Start"}</span>
      <span className={running ? "text-5xl tabular-nums" : "font-sans text-2xl font-bold"}>
        {running ? formatSeconds(Math.max(0, elapsed)) : `Cel: ${formatSeconds(TARGET_MS)}`}
      </span>
    </button>
  );
}

function Mlocka({ done }: EventProps) {
  const [count, setCount] = useState(0);
  const hits = useRef(0);
  const finish = useRef(done);
  useEffect(() => {
    finish.current = done;
  });
  const started = count > 0;
  useEffect(() => {
    if (!started) return;
    const t = setTimeout(() => finish.current(Math.min(250, hits.current)), TAP_MS);
    return () => clearTimeout(t);
  }, [started]);
  return (
    <button
      type="button"
      className={`${BIG} bg-pomidor active:bg-[#b93622]`}
      onPointerDown={() => setCount(++hits.current)}
    >
      <span className="text-8xl tabular-nums">{started ? count : "Klikaj!"}</span>
      {started && (
        <span aria-hidden className="h-3 w-2/3 overflow-hidden rounded-full bg-papier/30">
          <span className="block h-full origin-left bg-papier" style={{ animation: `kurczy ${TAP_MS}ms linear forwards` }} />
        </span>
      )}
    </button>
  );
}

function useStart() {
  const start = useRef(0);
  useEffect(() => {
    start.current = performance.now();
  }, []);
  return start;
}

function Pokolei({ board, done }: EventProps) {
  const start = useStart();
  const [next, setNext] = useState(1);
  const [wrong, setWrong] = useState(0);
  return (
    <>
      <p className="text-xl font-bold">
        Teraz {next}
        {wrong > 0 && <span className="text-[#a32c18]"> · kara {formatSeconds(wrong * 500, 1)}</span>}
      </p>
      <div className="grid flex-1 grid-cols-3 gap-3">
        {board.order.map((n) => (
          <button
            key={n}
            type="button"
            disabled={n < next}
            className="min-h-24 touch-none rounded-3xl bg-morski font-display text-5xl text-papier active:scale-95 disabled:opacity-20"
            onPointerDown={() => {
              if (n < next) return;
              if (n > next) {
                buzz(80);
                setWrong(wrong + 1);
              } else if (n === 9) done(Math.round(performance.now() - start.current) + wrong * 500);
              else setNext(n + 1);
            }}
          >
            {n}
          </button>
        ))}
      </div>
    </>
  );
}

/** Własne barwy, bo w palecie gry dwie są zielonkawe. Kształt pomaga, gdy ktoś słabo rozróżnia kolory. */
const INKS = [
  { name: "czerwony", color: "#ff6b4a" },
  { name: "niebieski", color: "#6cabff" },
  { name: "żółty", color: "#f2c230" },
  { name: "zielony", color: "#62c46a" },
];

function Kolor({ board, done }: EventProps) {
  const [at, setAt] = useState(0);
  const [score, setScore] = useState(0);
  const latest = useRef({ score, done });
  useEffect(() => {
    latest.current = { score, done };
  });
  useEffect(() => {
    const t = setTimeout(() => latest.current.done(latest.current.score), STROOP_MS);
    return () => clearTimeout(t);
  }, []);
  const { word, ink } = board.words[at % board.words.length]!;
  return (
    <>
      <div className="grid min-h-40 place-items-center gap-2 rounded-3xl bg-noc py-5" style={{ color: INKS[ink]!.color }}>
        <p className="font-display text-5xl">{INKS[word]!.name}</p>
        <Shape index={ink} className="size-7" />
      </div>
      <p className="text-center text-lg font-bold">Jaki to kolor liter? Wynik: {score}</p>
      <div className="grid flex-1 grid-cols-2 gap-3">
        {INKS.map((c, i) => (
          <button
            key={c.name}
            type="button"
            className="flex min-h-24 touch-none flex-col items-center justify-center gap-1 rounded-3xl text-xl font-bold text-noc active:scale-95"
            style={{ background: c.color }}
            onPointerDown={() => {
              if (i !== ink) buzz(80);
              setScore(score + (i === ink ? 1 : -1));
              setAt(at + 1);
            }}
          >
            <Shape index={i} className="size-7" />
            {c.name}
          </button>
        ))}
      </div>
    </>
  );
}

function Intruz({ board, done }: EventProps) {
  const start = useStart();
  const [at, setAt] = useState(0);
  const [wrong, setWrong] = useState(0);
  const crowd = board.crowds[at]!;
  return (
    <>
      <p className="text-xl font-bold">
        Plansza {at + 1} z {board.crowds.length}
        {wrong > 0 && <span className="text-[#a32c18]"> · kara {wrong} s</span>}
      </p>
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 12 }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Postać ${i + 1}: ${AVATARS[i === crowd.at ? crowd.odd : crowd.base]!.name}`}
            className="touch-none active:scale-95"
            onPointerDown={() => {
              if (i !== crowd.at) {
                buzz(80);
                setWrong(wrong + 1);
              } else if (at + 1 < board.crowds.length) setAt(at + 1);
              else done(Math.round(performance.now() - start.current) + wrong * 1000);
            }}
          >
            <Avatar id={AVATARS[i === crowd.at ? crowd.odd : crowd.base]!.id} className="w-full" />
          </button>
        ))}
      </div>
    </>
  );
}

export const EVENTS: Record<RefleksId, ComponentType<EventProps>> = {
  zielone: Zielone,
  piec: Piec,
  mlocka: Mlocka,
  pokolei: Pokolei,
  kolor: Kolor,
  intruz: Intruz,
};
