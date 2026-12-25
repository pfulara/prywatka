"use client";
import type { ServerStatus } from "@imprezownia/shared";
import { useEffect, useState } from "react";
import { serverUrl } from "@/lib/socket";

const REFRESH_MS = 5_000;

export function ServerCounts() {
  const [counts, setCounts] = useState<ServerStatus | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let over = false;
    let next: ReturnType<typeof setTimeout>;
    const load = async () => {
      try {
        const res = await fetch(`${serverUrl()}/status`, { cache: "no-store", signal: AbortSignal.timeout(8_000) });
        if (!res.ok) throw new Error(String(res.status));
        const data: ServerStatus = await res.json();
        if (over) return;
        setCounts(data);
        setFailed(false);
      } catch {
        if (over) return;
        // Stare liczby udawałyby aktualne.
        setCounts(null);
        setFailed(true);
      }
      next = setTimeout(load, REFRESH_MS);
    };
    void load();
    return () => {
      over = true;
      clearTimeout(next);
    };
  }, []);

  return (
    <>
      <dl className="grid gap-5 sm:grid-cols-2">
        <Count label="Otwarte pokoje" value={counts?.rooms} />
        <Count label="Gracze w grach" value={counts?.players} />
      </dl>
      <p role="status" className="text-lg font-medium">
        {failed ? "Serwer gry nie odpowiada. Próbuję dalej…" : "Liczby odświeżają się same co kilka sekund."}
      </p>
    </>
  );
}

function Count({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="flex flex-col gap-3 rounded-3xl border-3 border-braz bg-papier p-6">
      <dt className="text-xl font-bold">{label}</dt>
      <dd className="font-display text-8xl leading-none tabular-nums">{value ?? "–"}</dd>
    </div>
  );
}
