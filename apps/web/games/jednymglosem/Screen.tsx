import type { JednymglosemScreenView } from "@imprezownia/shared";
import { Avatar } from "@/components/Avatar";
import type { ScreenGameProps } from "../types";

export function JednymglosemScreen({ view, state, left }: ScreenGameProps<JednymglosemScreenView>) {
  const header = (
    <div className="flex items-center justify-between text-xl font-bold text-musztarda">
      <span>Jednym głosem</span>
      <span>
        Hasło {view.round + 1} z {view.rounds}
      </span>
    </div>
  );
  if (view.phase === "question")
    return (
      <div className="flex h-full flex-col">
        {header}
        <div className="flex flex-1 items-center gap-8">
          <h2 className="flex-1 font-display text-[3.6rem] leading-[1.08] text-balance">{view.prompt}</h2>
          <div
            className={`grid size-28 shrink-0 place-items-center rounded-full border-8 font-display text-5xl tabular-nums ${left < 5000 ? "border-pomidor" : "border-musztarda"}`}
          >
            {Math.ceil(left / 1000)}
          </div>
        </div>
        <p className="text-2xl font-bold">Wpiszcie to, co wpisze reszta. Nie podpowiadajcie!</p>
      </div>
    );

  const avatar = (id: string) => state.players.find((p) => p.id === id)?.avatar;
  const many = view.groups.length > 6;
  return (
    <div className="flex h-full flex-col gap-3">
      {header}
      <h2 className="font-display text-[2rem] leading-[1.1] text-balance">{view.prompt}</h2>
      {view.groups.length ? (
        <ol className={`my-auto grid grid-cols-2 gap-x-3 ${many ? "gap-y-1" : "gap-y-2.5"}`}>
          {view.groups.map((g) => (
            <li
              key={g.id}
              className={`flex min-w-0 items-center gap-2 rounded-xl px-3 font-bold ${many ? "min-h-[1.9rem] text-lg" : "min-h-16 py-1.5 text-2xl"} ${g.points ? "bg-musztarda text-braz" : "bg-krem/10"} ${g.playerIds.length > 6 ? "col-span-2" : ""}`}
            >
              <span className="min-w-0 flex-1 truncate">{g.text}</span>
              <span className="flex shrink-0 gap-0.5">
                {g.playerIds.map((id) => {
                  const a = avatar(id);
                  return a && <Avatar key={id} id={a} className={many ? "w-6" : g.playerIds.length > 3 ? "w-7" : "w-10"} />;
                })}
              </span>
              {g.points > 0 && <span className="font-display tabular-nums">+{g.points}</span>}
            </li>
          ))}
        </ol>
      ) : (
        <p className="my-auto text-3xl font-bold">Cisza jak makiem zasiał. Nikt nic nie wpisał.</p>
      )}
    </div>
  );
}
