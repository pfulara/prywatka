/** Zdanie z luką; po odsłonięciu luka wypełnia się prawdą. */
export function Prompt({ text, fill }: { text: string; fill?: string | null }) {
  const [before, rest = ""] = text.split("____");
  // Przecinek czy kropka tuż za luką nie może spaść do nowej linii.
  const [, glued = "", after = ""] = /^(\S*)([\s\S]*)$/.exec(rest) ?? [];
  return (
    <>
      {before}
      <span className="whitespace-nowrap">
        {fill ? (
          <mark className="rounded-lg bg-musztarda px-2 whitespace-normal text-braz">{fill}</mark>
        ) : (
          <span className="inline-block w-[4em] border-b-[0.12em] border-musztarda">
            <span className="sr-only">(luka)</span>
          </span>
        )}
        {glued}
      </span>
      {after}
    </>
  );
}
