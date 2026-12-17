import type { DobranockaScreenView } from "@imprezownia/shared";
import { Avatar } from "@/components/Avatar";
import { AdultBadge } from "@/components/ui";
import type { ScreenGameProps } from "../types";
import { Black } from "./Black";

export function DobranockaScreen({ view, state, left }: ScreenGameProps<DobranockaScreenView>) {
  const player = (id: string | undefined) => state.players.find((p) => p.id === id);
  const judge = player(view.judgeId);
  const winner = player(view.winner?.playerId);
  const best = view.winner ? view.options[view.winner.option] : null;
  const many = view.options.length > 6;
  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="flex items-center justify-between text-xl font-bold text-musztarda">
        <span className="flex items-center gap-3">
          {judge && <Avatar id={judge.avatar} className="w-9" />}
          Sędziuje {judge?.name ?? "nikt"}
          <AdultBadge className="text-base" />
        </span>
        <span>
          Runda {view.round + 1} z {view.rounds}
        </span>
      </div>
      {view.phase === "judge" ? (
        <>
          <div className="flex items-center gap-6">
            <h2 className={`flex-1 font-display leading-[1.15] text-balance ${many ? "text-[1.5rem]" : "text-[2.2rem]"}`}>
              <Black text={view.prompt} />
            </h2>
            <span className="font-display text-4xl text-musztarda tabular-nums">{Math.ceil(left / 1000)}</span>
          </div>
          <ul className={`grid flex-1 content-center ${many ? "grid-cols-3 gap-1.5" : "grid-cols-2 gap-4"}`}>
            {view.options.map((text, i) => (
              <li
                key={i}
                className={`flex animate-rise items-center rounded-2xl bg-papier font-bold text-braz ${many ? "min-h-12 px-3 py-1 text-base leading-[1.05]" : "min-h-20 px-5 py-2 text-2xl leading-tight"}`}
                style={{ animationDelay: `${i * 0.12}s` }}
              >
                <span className="min-w-0 break-words">{text}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="flex flex-1 flex-col justify-center gap-7">
          <h2 className="font-display text-[2.8rem] leading-[1.15] text-balance">
            <Black text={view.prompt} />
          </h2>
          {view.phase === "pick" ? (
            <p className="text-2xl font-medium">
              Wybierzcie karty na telefonach. Zostało {Math.ceil(left / 1000)} s.
            </p>
          ) : best ? (
            <div className="flex animate-rise items-center gap-6 rounded-3xl bg-musztarda px-7 py-5 text-braz">
              <p className="min-w-0 flex-1 font-display text-[2.4rem] leading-tight break-words">{best}</p>
              {winner && (
                <p className="w-32 shrink-0 text-center text-xl leading-tight font-bold break-words">
                  <Avatar id={winner.avatar} className="mx-auto mb-1 w-20" />
                  {winner.name}
                </p>
              )}
            </div>
          ) : (
            <p className="text-3xl font-bold">
              {view.options.length ? "Nie wybrano zwycięskiej karty. Bez punktu." : "Nikt nie zagrał karty. Aż tak wstyd?"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
