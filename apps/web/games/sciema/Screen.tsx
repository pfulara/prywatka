import { plural, type SciemaScreenView } from "@imprezownia/shared";
import { Avatar } from "@/components/Avatar";
import type { ScreenGameProps } from "../types";
import { Prompt } from "./Prompt";

const SHOWN_LIES = 6;

export function SciemaScreen({ view, state, left }: ScreenGameProps<SciemaScreenView>) {
  const reveal = view.phase === "reveal";
  const many = view.options.length > 8;
  const long = view.prompt.length + (view.truth?.length ?? 0) > 75;
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between text-xl font-bold text-musztarda">
        <span>{{ write: "Zmyślamy", vote: "Co jest prawdą?", reveal: "Cała prawda" }[view.phase]}</span>
        <span>
          Runda {view.round + 1} z {view.rounds}
        </span>
      </div>
      <div className={`flex items-center gap-8 ${view.phase === "write" ? "flex-1" : ""}`}>
        <h2
          className={`flex-1 font-display leading-[1.15] text-balance ${view.phase === "write" ? "text-[3.2rem]" : (reveal || many) && long ? "text-[1.35rem]" : reveal ? "text-[1.6rem]" : many ? "text-[1.75rem]" : "text-[2.3rem]"}`}
        >
          <Prompt text={view.prompt} fill={view.truth} />
        </h2>
        {!reveal && (
          <div
            className={`grid shrink-0 place-items-center rounded-full font-display tabular-nums ${many ? "size-16 border-6 text-3xl" : "size-24 border-8 text-5xl"} ${left < 10_000 ? "border-pomidor" : "border-musztarda"}`}
          >
            {Math.ceil(left / 1000)}
          </div>
        )}
      </div>
      {view.phase === "write" && (
        <p className="text-2xl font-medium">Wpiszcie na telefonach coś, w co uwierzy reszta stołu.</p>
      )}
      {view.phase === "vote" && (
        <ul className={`grid flex-1 content-center ${many ? "grid-cols-3 gap-1.5" : "grid-cols-2 gap-4"}`}>
          {view.options.map((text, i) => (
            <li
              key={i}
              className={`flex items-center rounded-2xl bg-papier font-bold text-braz ${many ? "min-h-10 px-3 py-0.5 text-[1.05rem] leading-[1.1]" : "min-h-16 px-5 py-2 text-[1.65rem] leading-tight"}`}
            >
              <span className="min-w-0 break-words">{text}</span>
            </li>
          ))}
        </ul>
      )}
      {reveal && <Reveal view={view} state={state} />}
    </div>
  );
}

function Reveal({ view, state }: Pick<ScreenGameProps<SciemaScreenView>, "view" | "state">) {
  const player = (id: string) => state.players.find((p) => p.id === id);
  const truth = view.reveal.find((o) => o.truth);
  const lies = view.reveal
    .filter((o) => !o.truth && o.voterIds.length > 0)
    .sort((a, b) => b.voterIds.length - a.voterIds.length);
  const hidden = lies.length - SHOWN_LIES;
  const faces = (ids: string[], sad: boolean) => (
    <span className="flex max-w-[60%] shrink-0 flex-wrap justify-end gap-1">
      {ids.map((id) => {
        const who = player(id);
        return who && <Avatar key={id} id={who.avatar} className="w-7" sad={sad} />;
      })}
    </span>
  );
  return (
    <div className="flex flex-1 flex-col justify-center gap-2.5">
      <div className="flex min-h-14 items-center justify-between gap-4 rounded-2xl bg-morski px-5 py-2 text-papier ring-4 ring-krem">
        <span className="text-2xl font-bold">
          {truth?.voterIds.length
            ? `Prawdę znalazło: ${plural(truth.voterIds.length, "osoba", "osoby", "osób")}`
            : "Prawdy nie znalazł nikt!"}
        </span>
        {faces(truth?.voterIds ?? [], false)}
      </div>
      <ul className="grid grid-cols-2 gap-2">
        {lies.slice(0, SHOWN_LIES).map((o, i) => (
          <li
            key={o.text}
            className="flex min-h-14 animate-rise items-center gap-3 rounded-2xl bg-papier px-4 py-1 text-braz"
            style={{ animationDelay: `${0.4 + i * 0.25}s` }}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-lg leading-[1.1] font-bold break-words">{o.text}</span>
              <span className="block truncate text-base leading-tight font-medium">
                Ściema: {o.authorIds.map((id) => player(id)?.name).filter(Boolean).join(", ") || "Wodzirej"}
              </span>
            </span>
            {faces(o.voterIds, true)}
          </li>
        ))}
      </ul>
      {lies.length === 0 && <p className="text-2xl font-medium">Tym razem nikt nie dał się nabrać.</p>}
      {hidden > 0 && (
        <p className="text-lg font-medium">I jeszcze {plural(hidden, "udana ściema", "udane ściemy", "udanych ściem")}.</p>
      )}
    </div>
  );
}
