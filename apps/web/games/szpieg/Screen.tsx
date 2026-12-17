import type { SzpiegScreenView } from "@imprezownia/shared";
import { Avatar } from "@/components/Avatar";
import type { ScreenGameProps } from "../types";

export function SzpiegScreen({ view, state, left }: ScreenGameProps<SzpiegScreenView>) {
  const player = (id: string | undefined) => state.players.find((p) => p.id === id);
  const asked = player(view.askedId);
  const claimant = player(view.claim?.playerId);
  const suspect = player(view.claim?.suspectId ?? undefined);
  const spy = player(view.truth?.spyId);
  return (
    <div className="flex h-full flex-col">
      <p className="text-xl font-bold text-musztarda">Runda {view.round + 1}</p>
      <div className="flex flex-1 flex-col justify-center gap-7">
        {view.phase === "question" && (
          <>
            <p className="flex items-center gap-4 text-3xl font-bold">
              {asked && <Avatar id={asked.avatar} className="w-20" />}
              Odpowiada {asked?.name}
            </p>
            <h2 className="font-display text-[3.4rem] leading-[1.1] text-balance">{view.question}</h2>
          </>
        )}
        {view.phase === "claim" && (
          <>
            <p className="flex items-center gap-4 text-3xl font-bold">
              {claimant && <Avatar id={claimant.avatar} className="w-20" />}
              {claimant?.name}
            </p>
            <h2 className="font-display text-[3.6rem] leading-[1.1] text-balance text-musztarda">
              {view.claim?.target === "place" ? "To ja jestem szpiegiem i znam miejsce!" : "Wiem, kto jest szpiegiem!"}
            </h2>
            <p className="text-2xl font-medium">
              {view.claim?.target === "place" ? "Wpisuje na telefonie, co to za miejsce." : "Wskazuje tę osobę na telefonie."} Zostało{" "}
              {Math.ceil(left / 1000)} s.
            </p>
          </>
        )}
        {view.truth && (
          <>
            <div className="grid grid-cols-2 gap-6">
              <div className="rounded-3xl bg-pomidor px-6 py-5 text-papier">
                <p className="text-xl font-bold">Szpieg</p>
                <p className="mt-2 flex items-center gap-3 font-display text-4xl leading-tight">
                  {spy && <Avatar id={spy.avatar} className="w-16 shrink-0" />}
                  <span className="min-w-0 break-words">{spy?.name ?? "poza stołem"}</span>
                </p>
              </div>
              <div className="rounded-3xl bg-morski px-6 py-5 text-papier">
                <p className="text-xl font-bold">Miejsce</p>
                <p className="mt-2 font-display text-4xl leading-tight break-words">{view.truth.place}</p>
              </div>
            </div>
            <p className="text-3xl leading-snug font-bold break-words">
              {view.delta && claimant ? (
                <>
                  {claimant.name}
                  {suspect ? ` wskazuje: ${suspect.name}. ` : view.claim?.text ? ` wpisuje: „${view.claim.text}”. ` : ": brak odpowiedzi. "}
                  {view.delta > 0 ? "Trafienie, +1 punkt" : "Pudło, −1 punkt"}
                </>
              ) : (
                "Bez punktów w tej rundzie."
              )}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
