"use client";
import { useEffect, useState } from "react";

const TONES = {
  pomidor: "bg-pomidor text-papier shadow-[0_0.35rem_0_#8f2616]",
  musztarda: "bg-musztarda text-braz shadow-[0_0.35rem_0_#966a0d]",
  morski: "bg-morski text-papier shadow-[0_0.35rem_0_#0f4745]",
  cichy: "bg-braz/10 text-current shadow-[0_0.35rem_0_rgb(46_26_18/0.18)]",
  ciemny: "bg-krem/10 text-krem shadow-[0_0.35rem_0_rgb(0_0_0/0.4)]",
} as const;

export function Button({
  tone = "pomidor",
  className = "",
  ...props
}: React.ComponentProps<"button"> & { tone?: keyof typeof TONES }) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-2xl px-6 py-3.5 text-lg font-bold transition-transform active:translate-y-1 active:shadow-none disabled:opacity-45 ${TONES[tone]} ${className}`}
    />
  );
}

/** Nieodwracalne rzeczy wymagają drugiego kliknięcia; po 3 s przycisk wraca do normy. */
export function ConfirmButton({
  onConfirm,
  confirmText,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "onClick"> & { onConfirm: () => void; confirmText: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <Button
      {...props}
      tone={armed ? "pomidor" : props.tone}
      onClick={() => {
        if (armed) onConfirm();
        setArmed(!armed);
      }}
    >
      {armed ? confirmText : children}
    </Button>
  );
}

export function TimeBar({ left, duration, className = "" }: { left: number; duration: number | null; className?: string }) {
  const share = duration ? Math.min(1, left / duration) : 0;
  return (
    <div className={`h-3 overflow-hidden rounded-full bg-braz/25 ${className}`} aria-hidden>
      <div
        className={`h-full origin-left rounded-full transition-transform duration-100 ease-linear ${share < 0.25 ? "bg-pomidor" : "bg-musztarda"}`}
        style={{ transform: `scaleX(${share})` }}
      />
    </div>
  );
}

/** Odpowiedzi A–D: kolor zawsze w parze z literą i kształtem. */
export const ANSWERS = [
  { letter: "A", bg: "bg-pomidor", text: "text-papier", shape: <circle cx="12" cy="12" r="9" /> },
  { letter: "B", bg: "bg-morski", text: "text-papier", shape: <rect x="3.5" y="3.5" width="17" height="17" rx="2" /> },
  { letter: "C", bg: "bg-musztarda", text: "text-braz", shape: <path d="M12 2.5 22 21H2z" /> },
  { letter: "D", bg: "bg-oliwka", text: "text-papier", shape: <path d="M12 1.5 22.5 12 12 22.5 1.5 12z" /> },
] as const;

export function Shape({ index, className = "" }: { index: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      {ANSWERS[index]!.shape}
    </svg>
  );
}

/** Kategoria w rogu telewizora; nazwa jest duża, bo czyta się ją z kanapy. */
export function Category({ name }: { name: string }) {
  return (
    <div className="flex items-baseline gap-3 leading-none">
      <span className="text-krem">Kategoria</span>
      <span className="font-display text-4xl leading-none text-musztarda first-letter:uppercase">{name}</span>
    </div>
  );
}

export function AdultBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-block rounded-md bg-noc px-1.5 py-0.5 font-sans leading-none font-bold tracking-normal text-musztarda ${className}`}>
      18+
    </span>
  );
}
