"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SCREEN_KEY, savedScreen, storage } from "@/lib/storage";
import { Button } from "./ui";

export function OpenRoom() {
  const router = useRouter();
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => setSaved(savedScreen()?.code ?? null), []);
  return (
    <section className="rounded-3xl border-3 border-braz bg-krem p-5">
      <p className="mb-3 text-lg font-bold">To urządzenie będzie ekranem</p>
      <Button
        tone="musztarda"
        className="w-full"
        onClick={() => {
          storage.remove(SCREEN_KEY);
          router.push("/ekran");
        }}
      >
        Otwórz pokój
      </Button>
      {saved && (
        <Link href="/ekran" className="mt-4 block text-center font-bold underline underline-offset-4">
          Wróć do pokoju {saved}
        </Link>
      )}
    </section>
  );
}
