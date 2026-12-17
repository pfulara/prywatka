import { ankiety as pool } from "@imprezownia/content";
import type { Team } from "@imprezownia/shared";
import { describe, expect, it } from "vitest";
import { ankiety, MAX_DUELS, ROUNDS } from "../src/games/ankiety";
import { findAnswer } from "../src/games/match";
import type { GameCtx } from "../src/games/types";

const ctx = (ids = ["o1", "o2", "p1", "p2"], offline: string[] = []): GameCtx => ({
  now: 1000,
  players: ids.map((id) => ({ id, connected: !offline.includes(id), team: (id[0] === "o" ? 0 : 1) as Team })),
  hostId: "o1",
  random: Math.random,
  used: new Set(),
});
const start = () => {
  const s = ankiety.init(ctx());
  const answers = () => s.questions[s.round]!.answers;
  const buzz = (team: Team) => ankiety.onAction(s, s.pair[team]!, { type: "buzz", step: s.step }, ctx());
  const say = (text: string) => ankiety.onAction(s, s.activeId!, { type: "answer", step: s.step, text }, ctx());
  const hit = (i: number) => say(answers()[i]!.text);
  const miss = () => say("zzzzqqq");
  return { s, answers, buzz, say, hit, miss };
};

describe("co ludzie powiedzą", () => {
  it("pierwszy klik odbiera głos rywalowi, a najwyższa odpowiedź bierze tablicę", () => {
    const { s, buzz, hit } = start();
    const step = s.step;
    const rival = s.pair[0]!;
    expect(buzz(1)).toBe(true);
    expect(ankiety.onAction(s, rival, { type: "buzz", step }, ctx())).toBe(false);
    expect(ankiety.onAction(s, rival, { type: "answer", step: s.step, text: "x" }, ctx())).toBe(false);
    hit(0);
    expect(s).toMatchObject({ phase: "play", owner: 1, misses: 0 });
    expect(s.activeId![0]).toBe("p");
  });

  it("w pojedynku wygrywa wyżej punktowana odpowiedź", () => {
    const a = start();
    a.buzz(0);
    a.hit(3);
    expect(a.s).toMatchObject({ phase: "duel", activeTeam: 1 });
    a.hit(1);
    expect(a.s.owner).toBe(1);
    const b = start();
    b.buzz(0);
    b.hit(2);
    b.miss();
    expect(b.s.owner).toBe(0);
    const c = start();
    c.buzz(0);
    c.miss();
    c.hit(4);
    expect(c.s.owner).toBe(1);
  });

  it("po pudłach wchodzi nowa para, ale nie bez końca", () => {
    const { s, buzz, miss } = start();
    const pair = [...s.pair];
    buzz(0);
    miss();
    miss();
    expect(s.phase).toBe("buzz");
    expect(s.pair).not.toEqual(pair);
    for (let i = 1; i < MAX_DUELS; i++) ankiety.onTimer(s, ctx());
    expect(s.phase).toBe("play");
  });

  it("odpowiada cała drużyna po kolei, a powtórka nie jest pudłem", () => {
    const { s, buzz, hit } = start();
    buzz(0);
    hit(0);
    const first = s.activeId;
    hit(0);
    expect(s).toMatchObject({ activeId: first, misses: 0, last: { result: "repeat" } });
    hit(1);
    expect(s.activeId).not.toBe(first);
    expect(s.activeId![0]).toBe("o");
  });

  it("trzy pudła oddają próbę przejęcia puli", () => {
    for (const steals of [true, false]) {
      const { s, buzz, hit, miss, answers } = start();
      const pts = answers().map((a) => a.points);
      buzz(0);
      hit(0);
      miss();
      ankiety.onTimer(s, ctx()); // cisza też jest pudłem
      miss();
      expect(s.phase).toBe("steal");
      expect(s.activeId![0]).toBe("p");
      if (steals) hit(1);
      else miss();
      expect(s.phase).toBe("reveal");
      expect(s.points).toEqual(steals ? [0, pts[0]! + pts[1]!] : [pts[0], 0]);
    }
  });

  it("odkryta tablica kończy rundę, a ostatnia liczy się podwójnie", () => {
    const { s, buzz, hit, answers } = start();
    for (let r = 0; r < ROUNDS; r++) {
      const before = s.points[0];
      const sum = answers().reduce((n, a) => n + a.points, 0);
      buzz(0);
      for (let i = 0; i < answers().length; i++) hit(i);
      expect(s.phase).toBe("reveal");
      expect(s.points[0] - before).toBe(sum * (r === ROUNDS - 1 ? 2 : 1));
      ankiety.onTimer(s, ctx());
    }
    expect(ankiety.isDone(s)).toBe(true);
    expect(ankiety.scores(s).get("o1")).toBe(ankiety.scores(s).get("o2"));
  });

  it("nie zdradza zakrytych odpowiedzi", () => {
    const { s, buzz, hit, answers } = start();
    buzz(0);
    hit(0);
    const seen = JSON.stringify([ankiety.screenView(s), ankiety.playerView(s, "o1")]);
    for (const a of answers().slice(1)) expect(seen).not.toContain(JSON.stringify(a.text));
  });

  it("zastępuje osobę, która wyszła", () => {
    const { s, buzz, hit } = start();
    buzz(0);
    hit(0);
    const gone = s.activeId!;
    ankiety.onPlayersChanged(s, ctx(undefined, [gone]));
    expect(s.activeId).not.toBe(gone);
    expect(s).toMatchObject({ phase: "play", misses: 0 });
  });

  it("sama kończy się bez graczy", () => {
    const s = ankiety.init(ctx());
    const empty = ctx(undefined, ["o1", "o2", "p1", "p2"]);
    ankiety.onPlayersChanged(s, empty);
    for (let i = 0; i < 200 && !ankiety.isDone(s); i++) ankiety.onTimer(s, empty);
    expect(ankiety.isDone(s)).toBe(true);
  });

  it("uznaje odmianę, literówki i synonimy", () => {
    const beach = pool.find((q) => q.question.includes("plażę"))!.answers;
    for (const t of ["ręcznik", "Ręczniki!", "recznk", "mokry ręcznik", "koc"])
      expect(findAnswer(t, beach), t).toBe(0);
    expect(findAnswer("okulary", beach)).toBe(4);
    for (const t of ["rower", "kot", "re"]) expect(findAnswer(t, beach), t).toBe(-1);
  });

  it("każdy zapis pasuje dokładnie do swojej odpowiedzi", () => {
    expect(new Set(pool.map((q) => q.question)).size).toBe(pool.length);
    const wrong: string[] = [];
    for (const q of pool)
      q.answers.forEach((a, i) => {
        for (const t of [a.text, ...a.aliases]) {
          // Żadna inna odpowiedź nie może rościć sobie prawa do tego samego zapisu.
          const rest = q.answers.map((x, j) => (j === i ? { text: "\u0000", aliases: [] } : x));
          if (findAnswer(t, q.answers) !== i) wrong.push(`${q.id} ${t} → ${findAnswer(t, q.answers)}`);
          else if (a.aliases.includes(t) && rest.some((x) => [x.text, ...x.aliases].includes(t))) wrong.push(`${q.id} ${t}`);
        }
        if (i > 0) expect(a.points).toBeLessThan(q.answers[i - 1]!.points);
      });
    expect(wrong).toEqual([]);
  });
});
