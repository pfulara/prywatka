import type { Metadata } from "next";
import { ServerCounts } from "@/components/ServerCounts";

export const metadata: Metadata = { title: "Status", robots: { index: false } };

export default function StatusPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center gap-8 px-6 py-10">
      <h1 className="font-display text-5xl leading-none text-pomidor sm:text-6xl">Co się dzieje na Prywatce?</h1>
      <ServerCounts />
    </main>
  );
}
