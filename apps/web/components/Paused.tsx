"use client";
import { motion } from "motion/react";
import { Button } from "./ui";

/** Zasłania cały ekran, dopóki gospodarz nie wznowi gry. Bez `onResume` tylko informuje. */
export function Paused({ onResume, big }: { onResume?: () => void; big?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="pauza"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-noc/90 px-6 text-center text-krem backdrop-blur-sm"
    >
      <motion.h1
        id="pauza"
        initial={{ scale: 0.6, rotate: -6 }}
        animate={{ scale: 1, rotate: -3 }}
        transition={{ type: "spring", stiffness: 260, damping: 16 }}
        className={`font-display leading-none text-balance text-musztarda ${big ? "text-[9rem]" : "text-5xl"}`}
      >
        Gra spauzowana
      </motion.h1>
      <div aria-hidden className="pasy h-5 w-64 rounded-full" />
      {onResume ? (
        <Button tone="musztarda" autoFocus className={big ? "px-12! py-5! text-3xl!" : "w-full max-w-xs text-xl"} onClick={onResume}>
          Wznów grę
        </Button>
      ) : (
        <p className={`font-medium ${big ? "text-3xl" : "text-xl"}`}>Gospodarz zaraz wznowi grę.</p>
      )}
    </motion.div>
  );
}
