"use client";
import { useSlow } from "@/lib/hooks";
import { Avatar } from "./Avatar";

/** Darmowy serwer zasypia bez gości, więc pierwsze wejście bywa wolniejsze. */
export function Waiting() {
  const slow = useSlow(true);
  return (
    <div className="flex flex-col items-center gap-5 text-center" role="status">
      <Avatar id="szklanka" className="w-28" />
      <p className="font-display text-3xl">{slow ? "Wodzirej parzy kawę…" : "Łączę…"}</p>
      {slow && <p className="max-w-xs text-lg">Serwer się budzi. To może chwilę potrwać.</p>}
    </div>
  );
}
