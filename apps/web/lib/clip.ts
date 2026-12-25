"use client";
import { useEffect, useRef, useState } from "react";

export const CLIP_S = 8;
const REVEAL_S = 7;

interface Clip {
  url: string;
  buffer: AudioBuffer;
  /** Początek najgłośniejszego fragmentu. */
  start: number;
  /** Wyrównanie głośności między utworami. */
  gain: number;
}

let shared: AudioContext | null = null;
const context = () => (shared ??= new AudioContext());

/** Szuka najmocniejszego fragmentu w środku nagrania, żeby nie trafić na ciszę. */
export function loudest(data: Float32Array, rate: number): { start: number; rms: number } {
  const step = Math.floor(rate / 4);
  const energy: number[] = [];
  for (let i = 0; i + step <= data.length; i += step) {
    let sum = 0;
    for (let j = i; j < i + step; j += 4) sum += data[j]! ** 2;
    energy.push(sum / (step / 4));
  }
  const size = CLIP_S * 4;
  // Z przodu pomijamy 2 s, a z tyłu zostawiamy miejsce na cały fragment.
  const first = Math.min(8, Math.max(0, energy.length - size));
  const last = Math.max(first, energy.length - (Math.max(CLIP_S, REVEAL_S) + 1) * 4);
  let best = { start: first / 4, rms: 0 };
  for (let i = first; i <= last; i++) {
    const rms = Math.sqrt(energy.slice(i, i + size).reduce((a, b) => a + b, 0) / size);
    if (rms > best.rms) best = { start: i / 4, rms };
  }
  return best;
}

/** Wczytuje fragment z wyprzedzeniem, a gra dopiero w pytaniu i przy odpowiedzi. */
export function useClip(url: string | null, phase: string, volume: number, paused = false) {
  const [clip, setClip] = useState<Clip | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [playing, setPlaying] = useState(false);
  const out = useRef<GainNode | null>(null);
  const level = useRef(volume);

  useEffect(() => {
    // Pauza wstrzymuje cały dźwięk w miejscu, więc piosenka gra potem dalej od tej samej nuty.
    if (paused) {
      void context().suspend();
      return;
    }
    // Po odświeżeniu strony przeglądarka czeka z dźwiękiem na pierwsze kliknięcie.
    const ctx = context();
    const sync = () => setBlocked(ctx.state !== "running");
    const wake = () => void ctx.resume();
    wake();
    const t = setTimeout(sync, 400);
    ctx.addEventListener("statechange", sync);
    document.addEventListener("pointerdown", wake);
    document.addEventListener("keydown", wake);
    return () => {
      clearTimeout(t);
      ctx.removeEventListener("statechange", sync);
      document.removeEventListener("pointerdown", wake);
      document.removeEventListener("keydown", wake);
    };
  }, [paused]);

  useEffect(() => {
    if (!url) return;
    const stop = new AbortController();
    (async () => {
      const res = await fetch(url, { signal: stop.signal });
      if (!res.ok) throw new Error(String(res.status));
      const buffer = await context().decodeAudioData(await res.arrayBuffer());
      const { start, rms } = loudest(buffer.getChannelData(0), buffer.sampleRate);
      if (!stop.signal.aborted) setClip({ url, buffer, start, gain: Math.min(2, Math.max(0.4, 0.18 / (rms || 0.18))) });
    })().catch(() => {
      if (!stop.signal.aborted) setFailed(url);
    });
    return () => stop.abort();
  }, [url]);

  useEffect(() => {
    level.current = volume;
    out.current?.gain.setTargetAtTime(volume, context().currentTime, 0.05);
  }, [volume]);

  const ready = clip && clip.url === url ? clip : null;
  const audible = phase === "question" || phase === "reveal";
  useEffect(() => {
    if (!ready || !audible || blocked) return;
    const ctx = context();
    const length = phase === "question" ? CLIP_S : REVEAL_S;
    const source = new AudioBufferSourceNode(ctx, { buffer: ready.buffer });
    const fade = new GainNode(ctx, { gain: ready.gain });
    const master = new GainNode(ctx, { gain: level.current });
    source.connect(fade).connect(master).connect(ctx.destination);
    const tail = phase === "question" ? 0.05 : 1.5;
    fade.gain.setValueAtTime(ready.gain, ctx.currentTime + length - tail);
    fade.gain.linearRampToValueAtTime(0, ctx.currentTime + length);
    source.onended = () => setPlaying(false);
    source.start(0, ready.start, length);
    out.current = master;
    setPlaying(true);
    return () => {
      source.onended = null;
      source.stop();
      master.disconnect();
      out.current = null;
      setPlaying(false);
    };
  }, [ready, audible, phase, blocked]);

  return { playing, blocked, failed: !!url && failed === url };
}
