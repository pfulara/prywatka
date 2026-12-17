import { Avatar } from "@/components/Avatar";
import { OpenRoom } from "@/components/OpenRoom";
import { RoomForm } from "@/components/RoomForm";

export default function Home() {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden px-6 py-8 sm:px-12 lg:px-20">
      <svg
        aria-hidden
        viewBox="0 0 600 600"
        className="pointer-events-none absolute right-0 bottom-0 w-[85vw] max-w-[min(62rem,105vh)] lg:w-[62vw]"
      >
        <g fill="none" strokeWidth="58">
          <circle cx="600" cy="600" r="540" stroke="#d8432b" />
          <circle cx="600" cy="600" r="482" stroke="#e0a526" />
          <circle cx="600" cy="600" r="424" stroke="#1f7a78" />
        </g>
        <circle cx="600" cy="600" r="395" fill="#2e1a12" />
      </svg>
      <div aria-hidden className="absolute right-[4%] bottom-[5%] hidden w-[20vw] max-w-80 grid-cols-2 gap-4 lg:grid">
        <Avatar id="pierog" className="animate-rise" />
        <Avatar id="telewizor" className="mt-10 animate-rise [animation-delay:120ms]" />
        <Avatar id="ogorek" className="animate-rise [animation-delay:240ms]" />
        <Avatar id="paprotka" className="mt-10 animate-rise [animation-delay:360ms]" />
      </div>

      <div className="relative max-w-4xl">
        <h1 className="font-display text-[clamp(3.1rem,8.6vw,9rem)] leading-[0.9] tracking-tight text-pomidor">
          Prywatka
        </h1>
        <p className="mt-6 max-w-md text-xl leading-snug font-medium text-pretty sm:text-2xl">
          Telewizor to wspólny ekran, a telefony gości są pilotami. Bez aplikacji i bez kont.
        </p>
      </div>

      <div className="relative mt-10 flex w-full max-w-md flex-col gap-5 lg:mt-auto lg:flex-col-reverse">
        <section className="rounded-3xl border-3 border-braz bg-krem p-5">
          <RoomForm />
        </section>
        <OpenRoom />
      </div>
    </main>
  );
}
