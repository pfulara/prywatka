export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Jak `pickUnused`, ale w jednej partii każda seria (np. film) pada najwyżej raz. */
export function pickDistinct<T extends { id: string }>(
  pool: readonly T[],
  count: number,
  seriesOf: (item: T) => string,
  used: Set<string>,
  random: () => number,
): T[] {
  const seen = new Set<string>();
  return Array.from({ length: count }, () => {
    const [item] = pickUnused(pool.filter((x) => !seen.has(seriesOf(x))), 1, used, random);
    seen.add(seriesOf(item!));
    return item!;
  });
}

/** Losuje treści, których pokój jeszcze nie widział. Gdy ich zabraknie, zaczyna pulę od nowa. */
export function pickUnused<T extends { id: string }>(
  pool: readonly T[],
  count: number,
  used: Set<string>,
  random: () => number,
): T[] {
  const fresh = shuffle(pool.filter((x) => !used.has(x.id)), random).slice(0, count);
  if (fresh.length < count) {
    const taken = new Set(fresh.map((x) => x.id));
    for (const x of pool) used.delete(x.id);
    const rest = pool.filter((x) => !taken.has(x.id));
    fresh.push(...shuffle(rest, random).slice(0, count - fresh.length));
  }
  for (const x of fresh) used.add(x.id);
  return fresh;
}
