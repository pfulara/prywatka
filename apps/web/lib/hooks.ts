"use client";
import { useEffect, useState } from "react";

/** Pozostały czas w ms według zegara serwera; w pauzie stoi. */
export function useTimeLeft(deadline: number | null, offset: number, pausedAt: number | null = null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline || pausedAt) return;
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 100);
    return () => clearInterval(t);
  }, [deadline, pausedAt]);
  return deadline ? Math.max(0, deadline - (pausedAt ?? now + offset)) : 0;
}

/** Prawda po upływie `ms`, jeśli `active` nie zgasło wcześniej. */
export function useSlow(active: boolean, ms = 1800): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => setSlow(true), ms);
    return () => {
      clearTimeout(t);
      setSlow(false);
    };
  }, [active, ms]);
  return slow;
}

/** Nie pozwala wygasić ekranu w trakcie zabawy (tam, gdzie przeglądarka to umie; wymaga HTTPS). */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let over = false;
    const ask = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const l = await navigator.wakeLock.request("screen");
        if (over) void l.release();
        else lock = l;
      } catch {}
    };
    void ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release();
    };
  }, [active]);
}
