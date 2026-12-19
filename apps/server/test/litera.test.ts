import { literaPhrases } from "@imprezownia/content";
import { LETTERS } from "@imprezownia/shared";
import { describe, expect, it } from "vitest";
import { litera as game, pool, REVEAL_MS, ROUNDS, TURN_MS } from "../src/games/litera";
import type { GameCtx } from "../src/games/types";

const IDS = ["a", "b", "c"];
const ctx = (ids = IDS, offline: string[] = [], now = 1000): GameCtx => ({
  now,
  players: ids.map((id) => ({ id, connected: !offline.includes(id) })),
  hostId: "a",
  random: Math.random,
  used: new Set(),
});
const begin = (text = "Mała żaba, ładna", ids = IDS) => {
  const s = game.init(ctx(ids));
  s.phrases = s.phrases.map((p) => ({ ...p, text }));
  s.queue = [...ids];
  const letter = (who: string, l: string, step = s.step) => game.onAction(s, who, { type: "letter", step, letter: l }, ctx(ids));
  const solve = (who: string, t: string) => game.onAction(s, who, { type: "solve", step: s.step, text: t }, ctx(ids));
  return { s, letter, solve, cells: () => (game.screenView(s) as { cells: string }).cells };
};

describe("litera po literze", () => {
  it("litera odsłania wszystkie swoje pola, a A i Ą to różne litery", () => {
    const { s, letter, cells } = begin("Mała łąka, raz");
    expect(cells()).toBe("____ ____, ___");
    for (const view of [game.screenView(s), ...IDS.map((id) => game.playerView(s, id))])
      expect(JSON.stringify(view).toLowerCase()).not.toContain("łąka");
    expect(letter("a", "A")).toBe(true);
    expect(cells()).toBe("_A_A ___A, _A_");
    expect(letter("b", "W")).toBe(true);
    expect(game.screenView(s)).toMatchObject({ misses: ["W"], activeId: "c", last: { kind: "miss", text: "W" } });
  });

  it("powtórzona litera i cudzy ruch nie zabierają tury", () => {
    const { s, letter, solve } = begin();
    const step = s.step;
    expect(letter("b", "A")).toBe(false);
    expect(letter("a", "A")).toBe(true);
    expect(letter("a", "M", step)).toBe(false);
    expect(letter("b", "A")).toBe(false);
    expect(letter("b", "a")).toBe(false);
    expect(solve("c", "Mała żaba, ładna")).toBe(false);
    expect(game.onAction(s, "b", { type: "letter", step: s.step, letter: "M" }, ctx(IDS, [], 1001 + TURN_MS))).toBe(false);
    expect(s.queue[0]).toBe("b");
  });

  it("pula maleje tylko po trafionej literze i trafia do osoby, która zgadła", () => {
    const { s, letter, solve } = begin();
    expect(pool(s)).toBe(1000);
    letter("a", "W");
    expect(pool(s)).toBe(1000);
    letter("b", "M");
    const now = pool(s);
    expect(now).toBeLessThan(1000);
    expect(solve("c", "mala zaba ladna")).toBe(true);
    expect(s).toMatchObject({ phase: "reveal", winnerId: "c" });
    expect(Object.fromEntries(game.scores(s))).toEqual({ c: now });
    expect(game.screenView(s)).toMatchObject({ cells: "MAŁA ŻABA, ŁADNA", pool: now });
  });

  it("w każdym haśle kolejna litera zmniejsza pulę", () => {
    const { s } = begin();
    for (const p of literaPhrases) {
      s.phrases[0] = p;
      s.used = new Set();
      let before = pool(s);
      expect(before).toBe(1000);
      for (const l of new Set([...p.text.toLocaleUpperCase("pl")].filter((c) => LETTERS.includes(c)))) {
        s.used.add(l);
        expect(pool(s), p.text).toBeLessThan(before);
        before = pool(s);
      }
      expect(before).toBe(0);
    }
  });

  it("złe hasło wyklucza do następnego, a gdy odpadną wszyscy, hasło się odkrywa", () => {
    const { s, solve } = begin();
    solve("a", "coś zupełnie innego");
    solve("b", "ładna żaba");
    expect(s.queue[0]).toBe("c");
    game.onTimer(s, ctx());
    expect(s.queue[0]).toBe("c");
    solve("c", "też nie");
    expect(s).toMatchObject({ phase: "reveal", winnerId: null });
    expect(game.scores(s).size).toBe(0);
    expect(game.timer(s)?.duration).toBe(REVEAL_MS);
    game.onTimer(s, ctx());
    expect(game.screenView(s)).toMatchObject({ phase: "guess", round: 1, outIds: [], misses: [], activeId: "a" });
  });

  it("ostatnia litera odkrywa hasło bez punktów", () => {
    const { s, letter } = begin("Oto ono");
    letter("a", "O");
    letter("b", "T");
    letter("c", "N");
    expect(s).toMatchObject({ phase: "reveal", winnerId: null });
  });

  it("bezczynny stół dochodzi do końca po pięciu hasłach", () => {
    const { s } = begin();
    let turns = 0;
    while (!game.isDone(s)) {
      if (s.phase === "guess") turns++;
      game.onTimer(s, ctx());
    }
    expect(turns).toBe(ROUNDS * IDS.length * 2);
  });

  it("czeka na zerwane połączenie, pomija nieobecnych i usuwa tych, którzy wyszli", () => {
    const { s, letter } = begin();
    game.onPlayersChanged(s, ctx(IDS, ["a"]));
    expect(s.queue[0]).toBe("a");
    const step = s.step;
    game.onPlayersChanged(s, ctx(["b", "c", "d"]));
    expect(s.queue).toEqual(["b", "c", "d"]);
    expect(s.step).toBeGreaterThan(step);
    game.onAction(s, "b", { type: "letter", step: s.step, letter: "M" }, ctx(["b", "c", "d"], ["c"]));
    expect(s.queue[0]).toBe("d");
    expect(letter("d", "Z")).toBe(true);
  });

  it("hasła są różne i dają się zapisać klawiaturą", () => {
    expect(literaPhrases.length).toBeGreaterThan(200);
    expect(new Set(literaPhrases.map((p) => p.id)).size).toBe(literaPhrases.length);
    for (const { text } of literaPhrases)
      for (const c of text.toLocaleUpperCase("pl")) expect(LETTERS.includes(c) || " ,.'!?-".includes(c), text).toBe(true);
  });
});
