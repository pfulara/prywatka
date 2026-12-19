import type { ClientToServer, PlayerState, ServerToClient } from "@imprezownia/shared";
import { expect, test, type Page } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import { botJoin, table, toRanking } from "./stol";

const NAMES = ["Ola", "Kuba", "Grzegorz", "Żółw Łukasz"];

/** Ola z Kubą w Ogórkach, reszta w Pomidorach. */
async function pickTeams(phones: Page[]) {
  for (const [i, p] of phones.entries())
    await p.getByRole("button", { name: i < 2 ? /^Ogórki/ : /^Pomidory/ }).click();
}

test("Ani słowa: drużyny, hasła tylko dla właściwych osób i punkty", async ({ page, browser }) => {
  const { phones, errors, shot, fits } = await table(page, browser, NAMES);
  const host = phones[0]!;
  await fits();
  await shot("druzyny-0-poczekalnia", host);
  await host.getByRole("button", { name: "Zagrajmy: Ani słowa!" }).click();
  await host.getByRole("button", { name: "Losuj drużyny" }).click();
  await expect(page.getByText("Wszyscy wybrali")).toBeVisible();
  await pickTeams(phones);
  await expect(page.getByRole("heading", { name: "Ogórki 2" })).toBeVisible();
  await fits();
  await shot("druzyny-1-wybor", host);
  await host.getByRole("button", { name: "Zaczynamy" }).click();
  await page.getByRole("button", { name: "Pomiń" }).click();

  const seen = new Set<number>();
  for (let turn = 1; turn <= 8; turn++) {
    await expect(page.getByText(`Tura ${turn} z 8`)).toBeVisible();
    const guessing = turn % 2 ? [0, 1] : [2, 3];
    const judges = turn % 2 ? [2, 3] : [0, 1];
    const start = (i: number) => phones[i]!.getByRole("button", { name: "Start" });
    await expect.poll(async () => (await start(guessing[0]!).count()) + (await start(guessing[1]!).count())).toBe(1);
    const d = (await start(guessing[0]!).count()) ? guessing[0]! : guessing[1]!;
    const mate = phones[guessing.find((i) => i !== d)!]!;
    seen.add(d);
    await start(d).click();
    const word = phones[judges[0]!]!.getByTestId("haslo");
    const first = (await word.textContent())!;
    await expect(phones[d]!.getByTestId("haslo")).toHaveText(first);
    await expect(mate.getByText("Zgaduj!")).toBeVisible();
    await expect(mate.getByText(first, { exact: true })).toHaveCount(0);
    await expect(page.getByText(first, { exact: true })).toHaveCount(0);
    if (turn === 1) await shot("anislowa-2-tura", phones[judges[0]!]);
    if (turn === 1) await shot("anislowa-2b-opisuje", phones[d]);
    await phones[judges[0]!]!.getByRole("button", { name: "Zgadnięte" }).click();
    await expect(word).not.toHaveText(first);
    if (turn === 1) {
      const second = (await word.textContent())!;
      await phones[judges[1]!]!.getByRole("button", { name: "Zgadnięte" }).click();
      await expect(word).not.toHaveText(second);
      await phones[d]!.getByRole("button", { name: "Pas" }).click();
      await expect(page.getByText(/ pas$/)).toBeVisible();
      await phones[judges[1]!]!.getByRole("button", { name: "Zakazane słowo" }).click();
      await expect(page.getByText(/ −1$/)).toBeVisible();
    }
    await fits();
    await page.getByRole("button", { name: "Pomiń" }).click();
    await expect(page.getByRole("heading", { name: /: \+1$/ })).toBeVisible();
    if (turn === 1) await shot("anislowa-3-koniec-tury");
    await page.getByRole("button", { name: "Pomiń" }).click();
  }
  expect(seen.size).toBe(4);
  await toRanking(page);
  await fits();
  await shot("druzyny-4-ranking");
  expect(errors).toEqual([]);
});

test("Słowo za słowo: podpowiedzi na zmianę, przyciski gospodarza i punkt", async ({ page, browser }) => {
  const { phones, errors, shot, fits } = await table(page, browser, NAMES);
  const host = phones[0]!;
  await host.getByRole("button", { name: "Zagrajmy: Słowo za słowo" }).click();
  await pickTeams(phones);
  await host.getByRole("button", { name: "Zaczynamy" }).click();
  await expect(page.getByRole("heading", { name: "Słowo za słowo" })).toBeVisible();
  await fits();
  await shot("slowo-0-zasady");
  await page.getByRole("button", { name: "Pomiń" }).click();

  const CLUES = ["Wakacje", "Lato", "Słodkie", "Babcia"];
  const clue = async (who: Page, text: string) => {
    await who.getByRole("textbox").fill(text);
    await who.getByRole("button", { name: "Pokaż" }).click();
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  };
  for (let round = 1; round <= 6; round++) {
    await expect(page.getByText(`Hasło ${round} z 6`)).toBeVisible();
    const start = (p: Page) => p.getByRole("button", { name: "Start" });
    let giver: Page | undefined;
    await expect
      .poll(async () => {
        for (const p of phones) if (await start(p).count()) giver = p;
        return !!giver;
      })
      .toBe(true);
    const starts = phones.indexOf(giver!) < 2 ? 0 : 1;
    expect(starts).toBe((round - 1) % 2);
    await expect.poll(async () => Promise.all(phones.map((p) => p.getByTestId("haslo").count()))).toContain(1);
    const knows: Page[] = [];
    for (const p of phones) if (await p.getByTestId("haslo").count()) knows.push(p);
    expect(knows).toHaveLength(2);
    const word = (await giver!.getByTestId("haslo").textContent())!;
    await start(giver!).click();
    if (round === 1) {
      const rival = knows.find((p) => p !== giver)!;
      await giver!.getByRole("textbox").fill("dwa słowa");
      await giver!.getByRole("button", { name: "Pokaż" }).click();
      await expect(giver!.getByText("Tylko jedno słowo!")).toBeVisible();
      for (const [i, text] of CLUES.entries()) {
        const who = i % 2 ? rival : giver!;
        await clue(who, text);
        if (i === 3) {
          await expect(page.getByText(word, { exact: true })).toHaveCount(0);
          await fits();
          await shot("slowo-1-gra", who);
        }
        if (i < 3) await host.getByRole("button", { name: "Zakończ turę" }).click();
      }
      await shot("slowo-2-gospodarz", host);
    }
    if (round === 2) {
      await host.getByRole("button", { name: "Odkryj hasło" }).click();
      await host.getByRole("button", { name: "Bez punktu, na pewno?" }).click();
      await expect(page.getByText(/Nikt nie zgadł/)).toBeVisible();
    } else {
      await host.getByRole("button", { name: "Przyznaj punkt" }).click();
      await expect(page.getByText(/^Punkt dla drużyny/)).toBeVisible();
    }
    await expect(page.getByRole("heading", { name: word, exact: true })).toBeVisible();
    await fits();
    if (round === 1) await shot("slowo-3-haslo", host);
    await page.getByRole("button", { name: "Pomiń" }).click();
  }
  await toRanking(page);
  expect(errors).toEqual([]);
});

test("Gry drużynowe mieszczą 16 osób", async ({ page, browser }) => {
  const { shot, fits } = await table(page, browser, []);
  const code = (await page.getByTestId("code").textContent())!;
  const bots: Socket<ServerToClient, ClientToServer>[] = [];
  for (let i = 0; i < 16; i++) {
    const bot: (typeof bots)[number] = io("http://localhost:4100", { transports: ["websocket"], forceNew: true });
    bot.on("state", (s) => {
      const { view, me } = s as PlayerState;
      if (view?.game === "anislowa" && view.role === "judge" && view.card && view.card.index < 20)
        bot.emit("action", { type: "card", round: view.round, card: view.card.index, result: "guessed" }, () => {});
      if (view?.game === "slowozaslowo" && view.phase === "play" && view.pair[view.team] === me && !view.myClue)
        bot.emit("action", { type: "clue", step: view.step, text: `Konstantynopolitan${view.clues.length}` }, () => {});
    });
    expect((await botJoin(bot, code, `Długa ksywka${i}`)).ok).toBe(true);
    bots.push(bot);
  }
  const skip = page.getByRole("button", { name: "Pomiń" });
  await page.getByRole("button", { name: /Ani słowa/ }).click();
  await page.getByRole("button", { name: "Losuj drużyny" }).click();
  await expect(page.getByRole("heading", { name: "Ogórki 8" })).toBeVisible();
  await fits();
  await shot("druzyny-16");
  await page.getByRole("button", { name: "Zaczynamy" }).click();
  await skip.click();
  await skip.click();
  await page.waitForTimeout(600);
  await fits();
  await skip.click();
  await expect(page.getByRole("heading", { name: /: \+20$/ })).toBeVisible();
  await fits();
  await shot("anislowa-16");
  await page.getByRole("button", { name: "Zakończ grę" }).click();
  await page.getByRole("button", { name: "Na pewno?" }).click();

  await page.getByRole("button", { name: /Słowo za/ }).click();
  await page.getByRole("button", { name: "Zaczynamy" }).click();
  await skip.click();
  for (let round = 1; round <= 6; round++) {
    await expect(page.getByText(`Hasło ${round} z 6`)).toBeVisible();
    await skip.click();
    // Dziesięć najdłuższych podpowiedzi musi się zmieścić.
    for (let turn = 1; turn <= 10; turn++) {
      await expect(page.getByRole("list", { name: "Podpowiedzi" }).getByRole("listitem")).toHaveCount(turn);
      if (turn === 10) await fits();
      if (turn === 10 && round === 1) await shot("slowo-16");
      await skip.click();
    }
    await expect(page.getByText(/Nikt nie zgadł/)).toBeVisible();
    await fits();
    await skip.click();
  }
  await toRanking(page);
  await fits();
  bots.forEach((b) => b.close());
});
