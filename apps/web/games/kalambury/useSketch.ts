"use client";
import { CANVAS, MAX_BATCH, MAX_COORDS, type Stroke } from "@imprezownia/shared";
import { useEffect, useRef, useState } from "react";

const SEND_EVERY = 100;
/** Krótsze ruchy palca pomijamy; kreska wygląda tak samo, a danych jest mniej. */
const MIN_STEP = 6;

interface LocalStroke extends Stroke {
  /** Ile współrzędnych serwer już potwierdził. */
  sent: number;
}

/**
 * Rysunek powstaje od razu na telefonie, a w tle dosyłamy brakujące punkty, po jednej paczce.
 * Niepotwierdzona paczka pójdzie jeszcze raz, więc zerwane Wi-Fi nie gubi kresek.
 */
export function useSketch(round: number, saved: Stroke[], act: (a: unknown) => Promise<string | null>) {
  const strokes = useRef<LocalStroke[] | null>(null);
  strokes.current ??= saved.map((s) => ({ ...s, points: [...s.points], sent: s.points.length }));
  const trim = useRef<number | null>(null);
  const actRef = useRef(act);
  const [, redraw] = useState(0);
  useEffect(() => {
    actRef.current = act;
  });

  useEffect(() => {
    let busy = false;
    const sync = async () => {
      if (busy) return;
      busy = true;
      try {
        const keep = trim.current;
        if (keep !== null) {
          const failed = await actRef.current({ type: "trim", round, strokes: keep });
          if (!failed && trim.current === keep) trim.current = null;
          return;
        }
        const list = strokes.current!;
        const i = list.findIndex((s) => s.sent < s.points.length);
        if (i < 0) return;
        const s = list[i]!;
        const from = s.sent;
        const points = s.points.slice(from, from + MAX_BATCH);
        const failed = await actRef.current({ type: "draw", round, stroke: i, from, pen: s.pen, points });
        if (!failed) s.sent = from + points.length;
      } finally {
        busy = false;
      }
    };
    const t = setInterval(sync, SEND_EVERY);
    return () => clearInterval(t);
  }, [round]);

  const size = () => strokes.current!.reduce((n, s) => n + s.points.length, 0);
  const clamp = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * CANVAS);

  return {
    strokes: strokes.current as Stroke[],
    /** Współrzędne jako ułamek kartki. */
    begin(x: number, y: number, pen: number) {
      if (size() + 4 > MAX_COORDS) return;
      const p = [clamp(x), clamp(y)];
      // Powtórzony punkt sprawia, że samo dotknięcie rysuje kropkę.
      strokes.current!.push({ pen, points: [...p, ...p] as number[], sent: 0 });
      redraw((n) => n + 1);
    },
    extend(x: number, y: number) {
      const points = strokes.current!.at(-1)?.points;
      if (!points || size() + 2 > MAX_COORDS) return;
      const [px, py] = [clamp(x), clamp(y)];
      if (Math.hypot(px - points.at(-2)!, py - points.at(-1)!) < MIN_STEP) return;
      points.push(px, py);
      redraw((n) => n + 1);
    },
    keep(count: number) {
      strokes.current!.splice(count);
      trim.current = Math.min(trim.current ?? count, count);
      redraw((n) => n + 1);
    },
  };
}
