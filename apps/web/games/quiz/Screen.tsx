import type { PublicPlayer, QuizScreenView } from "@imprezownia/shared";
import { Avatar } from "@/components/Avatar";
import { ANSWERS, Category, Shape } from "@/components/ui";
import type { ScreenGameProps } from "../types";

export function QuizScreen({ view, state, left }: ScreenGameProps<QuizScreenView>) {
  const reveal = view.correct !== null;
  // Cytaty bywają dłuższe od pytań, więc mają mniejsze litery.
  const quote = view.game === "cytaty";
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between text-xl font-bold text-musztarda">
        <Category name={view.category} />
        <span>
          {quote ? "Cytat" : "Pytanie"} {view.round + 1} z {view.rounds}
        </span>
      </div>
      <div className="flex flex-1 items-center gap-8">
        <h2 className={`flex-1 font-display leading-[1.08] text-balance ${quote ? "text-[2.4rem]" : "text-[2.9rem]"}`}>{view.question}</h2>
        {!reveal && (
          <div
            className={`grid size-24 shrink-0 place-items-center rounded-full border-8 font-display text-5xl tabular-nums ${left < 5000 ? "border-pomidor" : "border-musztarda"}`}
          >
            {Math.ceil(left / 1000)}
          </div>
        )}
      </div>
      <AnswerGrid view={view} players={state.players} />
    </div>
  );
}

/**
 * Odpowiedzi A–D, a po odsłonięciu także kto co wybrał. Z `picksBelow` postacie stoją pod tekstem,
 * w miejscu zarezerwowanym od początku, więc ramka nie zmienia rozmiaru.
 */
export function AnswerGrid({
  view,
  players,
  picksBelow = false,
  stacked = false,
}: {
  view: Pick<QuizScreenView, "answers" | "correct" | "picks">;
  players: PublicPlayer[];
  picksBelow?: boolean;
  /** Odpowiedzi jedna pod drugą, gdy obok stoi obrazek. */
  stacked?: boolean;
}) {
  const reveal = view.correct !== null;
  const player = (id: string) => players.find((p) => p.id === id);
  return (
    <ul className={`grid ${stacked ? "" : "grid-cols-2"} ${picksBelow ? "auto-rows-fr gap-3" : "gap-4"}`}>
      {view.answers.map((text, i) => {
        const a = ANSWERS[i]!;
        const good = view.correct === i;
        const pickers = view.picks.flatMap((p) => (p.choice === i ? (player(p.playerId) ?? []) : []));
        const answer = (
          <>
            <Shape index={i} className={`shrink-0 ${picksBelow ? "size-8" : "size-9"}`} />
            <span className="font-display text-3xl">{a.letter}</span>
            <span className={`min-w-0 flex-1 font-bold break-words ${picksBelow ? "text-[1.4rem] leading-[1.15]" : "text-[1.65rem] leading-tight"}`}>{text}</span>
          </>
        );
        return (
          <li
            key={i}
            className={`flex ${stacked ? "" : "min-h-24"} rounded-3xl px-5 ${picksBelow ? "flex-col gap-1 py-2" : "items-center gap-4 py-2.5"} transition duration-500 ${a.bg} ${a.text} ${reveal && !good ? "opacity-35 saturate-50" : ""} ${good ? "scale-[1.01] ring-6 ring-krem" : ""}`}
          >
            {picksBelow ? (
              <>
                <span className="flex flex-1 items-center gap-3">{answer}</span>
                {/* Zawsze jeden rząd: przy pełnym stole postacie nachodzą na siebie. */}
                <span data-testid="typy" className="flex h-8">
                  {pickers.map((p) => (
                    <span key={p.id} className="max-w-9 min-w-0 flex-1">
                      <Avatar id={p.avatar} className="w-8 max-w-none" sad={!good} />
                    </span>
                  ))}
                </span>
              </>
            ) : (
              <>
                {answer}
                {reveal && (
                  <span className="flex max-w-40 flex-wrap justify-end gap-1">
                    {pickers.map((p) => (
                      <Avatar key={p.id} id={p.avatar} className="w-8" sad={!good} />
                    ))}
                  </span>
                )}
              </>
            )}
            {good && <span className="sr-only">Poprawna odpowiedź</span>}
          </li>
        );
      })}
    </ul>
  );
}
