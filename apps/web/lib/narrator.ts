"use client";
import type { NarratorLine } from "@imprezownia/shared";
import { useEffect, useRef, useState } from "react";
import { storage } from "./storage";

const KEY = "imprezownia:glos";

/** Czyta kwestie Wodzireja. Bez polskiego głosu milczy, a tekst i tak widać w dymku. */
export function useNarrator(line: NarratorLine | null, paused = false) {
  const [volume, setVolumeState] = useState(0.9);
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const spoken = useRef(0);

  useEffect(() => {
    const saved = Number(storage.get(KEY) ?? NaN);
    if (saved >= 0 && saved <= 1) setVolumeState(saved);
    const synth = window.speechSynthesis;
    if (!synth) return;
    const load = () => {
      const polish = synth.getVoices().filter((v) => /^pl\b/i.test(v.lang.replace("_", "-")));
      const nice = polish.find((v) => /google|natural|premium|enhanced|ulepsz/i.test(v.name));
      setVoice(nice ?? polish[0] ?? null);
    };
    load();
    synth.addEventListener("voiceschanged", load);
    return () => {
      synth.removeEventListener("voiceschanged", load);
      synth.cancel();
    };
  }, []);

  useEffect(() => {
    if (!line || !voice || line.id <= spoken.current) return;
    spoken.current = line.id;
    if (volume === 0) return;
    const u = new SpeechSynthesisUtterance(line.text);
    u.voice = voice;
    u.lang = voice.lang;
    u.volume = volume;
    u.rate = 1.02;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }, [line, voice, volume]);

  // Pauza zawiesza zdanie w pół słowa, a wznowienie je kończy.
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth || !paused) return;
    synth.pause();
    return () => synth.resume();
  }, [paused]);

  const setVolume = (v: number) => {
    setVolumeState(v);
    storage.set(KEY, String(v));
    if (v === 0) window.speechSynthesis?.cancel();
  };
  return { volume, setVolume, hasVoice: !!voice };
}
