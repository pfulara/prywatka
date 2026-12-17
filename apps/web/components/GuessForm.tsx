"use client";
import { useState } from "react";
import { Button } from "./ui";

interface Props {
  label: React.ReactNode;
  max: number;
  submit: string;
  /** Ostatni nietrafiony strzał, jeśli wolno próbować dalej. */
  miss?: string | null;
  send: (text: string) => Promise<string | null>;
}

/** Pole na wpisaną odpowiedź. Po wysłaniu jest od razu puste, gotowe na następną próbę. */
export function GuessForm({ label, max, submit, miss, send }: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const problem = await send(text);
        setBusy(false);
        setError(problem);
        if (!problem) setText("");
      }}
    >
      <label htmlFor="odpowiedz" className="text-lg font-bold">
        {label}
      </label>
      <input
        id="odpowiedz"
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={max}
        autoComplete="off"
        enterKeyHint="send"
        className="-mt-2 w-full rounded-2xl border-3 border-braz bg-papier px-4 py-3 text-2xl font-bold"
      />
      <p className="min-h-7 font-bold break-words text-[#a32c18]" role="status">
        {error ?? (miss ? `„${miss}” to nie to. Próbuj dalej!` : "")}
      </p>
      <Button type="submit" disabled={busy || !text.trim()} className="text-xl">
        {submit}
      </Button>
    </form>
  );
}
