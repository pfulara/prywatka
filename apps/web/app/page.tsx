import { GAME_IDS, GAMES, MAX_PLAYERS } from "@imprezownia/shared";
import { Avatar } from "@/components/Avatar";
import { OpenRoom } from "@/components/OpenRoom";
import { RoomForm } from "@/components/RoomForm";
import { AdultBadge } from "@/components/ui";

const STEPS = [
  ["Otwórz pokój na telewizorze.", "Na ekranie pojawi się czteroliterowy kod."],
  ["Goście wpisują kod na telefonach.", `Wybierają imię i postać. Do ${MAX_PLAYERS} osób.`],
  ["Gospodarz wybiera grę.", "Zasady wyświetlą się przed startem."],
  ["Punkty trafiają do rankingu wieczoru.", "Grajcie w dowolnej kolejności, ile chcecie."],
] as const;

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

      <div className="relative grid flex-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:gap-16">
        <div className="flex flex-col">
          <h1 className="font-display text-[clamp(3.1rem,8.6vw,9rem)] leading-[0.9] tracking-tight text-pomidor">
            Prywatka
          </h1>
          <p className="mt-6 max-w-[22em] text-[clamp(1.125rem,0.6rem+1.9vw,1.75rem)] leading-snug font-medium text-pretty">
            Telewizor to wspólny ekran, a telefony gości są pilotami. Bez aplikacji i bez kont.
          </p>
          <div aria-hidden className="mt-8 hidden gap-3 lg:flex">
            <Avatar id="pierog" className="w-16 animate-rise" />
            <Avatar id="telewizor" className="mt-4 w-16 animate-rise [animation-delay:120ms]" />
            <Avatar id="ogorek" className="w-16 animate-rise [animation-delay:240ms]" />
            <Avatar id="paprotka" className="mt-4 w-16 animate-rise [animation-delay:360ms]" />
          </div>

          <div className="mt-10 flex w-full lg:max-w-md flex-col gap-5 lg:mt-auto lg:flex-col-reverse">
            <section className="rounded-3xl border-3 border-braz bg-krem p-5">
              <RoomForm />
            </section>
            <OpenRoom />
          </div>
        </div>

        <aside className="flex flex-col gap-5 lg:justify-center">
          <section className="rounded-3xl border-3 border-braz bg-papier p-6">
            <h2 className="font-display text-3xl leading-none">Jak to działa?</h2>
            <ol className="mt-4 flex flex-col gap-3">
              {STEPS.map(([title, body], i) => (
                <li key={title} className="flex items-start gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-morski font-display text-papier">
                    {i + 1}
                  </span>
                  <p className="leading-snug text-pretty">
                    <strong>{title}</strong> {body}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-3xl border-3 border-braz bg-krem p-6">
            <h2 className="font-display text-3xl leading-none">W programie {GAME_IDS.length} gier</h2>
            <p className="mt-3 leading-snug text-pretty">
              Quizy z wiedzy i muzyki, zgadywanie liczb i emotek, kalambury rysowane palcem na telefonie, blefowanie w
              Ściemie i Szpiegu oraz gry drużynowe, w których naprowadzasz swoich jednym słowem albo opisujesz hasło bez zakazanych słów. Każda trwa kilka minut, większość rusza już
              we dwoje. Na późną godzinę jest też coś tylko dla dorosłych.
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {GAME_IDS.map((id) => {
                const g = GAMES[id];
                return (
                  <li
                    key={id}
                    title={g.pitch}
                    className="flex items-center gap-1.5 rounded-full border-2 border-braz bg-papier px-3 py-1 text-sm font-bold"
                  >
                    {g.name}
                    {g.adult && <AdultBadge className="text-xs" />}
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </div>
    </main>
  );
}
