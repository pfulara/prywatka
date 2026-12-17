"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "./ui";

export function RoomForm({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initial);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.length === 4) router.push(`/${code}`);
      }}
    >
      <label htmlFor="kod" className="text-lg font-bold">
        Kod z telewizora
      </label>
      <div className="flex gap-3">
        <input
          id="kod"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          placeholder="KRZK"
          className="w-full min-w-0 rounded-2xl border-3 border-braz bg-papier px-2 py-2 text-center font-display text-3xl tracking-widest sm:text-4xl uppercase placeholder:text-braz/20"
        />
        <Button type="submit" disabled={code.length !== 4}>
          Wchodzę
        </Button>
      </div>
    </form>
  );
}
