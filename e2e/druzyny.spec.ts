import type { ClientToServer, PlayerState, ServerToClient } from "@imprezownia/shared";
import { expect, test, type Page } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import { table, toRanking } from "./stol";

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

test("Co ludzie powiedzą: pojedynek, pudła i przejęcie", async ({ page, browser }) => {
  const { phones, errors, shot, fits } = await table(page, browser, NAMES);
  await phones[0]!.getByRole("button", { name: "Zagrajmy: Co ludzie powiedzą?" }).click();
  await pickTeams(phones);
  await page.getByRole("button", { name: "Zaczynamy" }).click();
  await page.getByRole("button", { name: "Pomiń" }).click();

  const holder = async (find: (p: Page) => ReturnType<Page["locator"]>) => {
    let who: Page | undefined;
    await expect
      .poll(async () => {
        for (const p of phones) if (await find(p).count()) who = p;
        return !!who;
      })
      .toBe(true);
    return who!;
  };
  let previous: Page | undefined;
  const miss = async (n: number) => {
    // Telefon poprzedniej osoby może jeszcze przez chwilę pokazywać pole odpowiedzi.
    if (previous) await expect(previous.getByRole("button", { name: "Odpowiadam" })).toHaveCount(0);
    const p = await holder((x) => x.getByRole("button", { name: "Odpowiadam" }));
    previous = p;
    const text = `xqzw${"abcdefgh"[n]}`;
    await p.getByRole("textbox").fill(text);
    await p.getByRole("button", { name: "Odpowiadam" }).click();
    await expect(page.getByText(`„${text}” pudło`)).toBeVisible();
    return p;
  };
  await expect(page.getByText("Runda 1 z 5")).toBeVisible();
  await expect(page.getByLabel("zakryta").first()).toBeVisible();
  const buzzer = await holder((p) => p.getByRole("button", { name: "Wiem!" }));
  await shot("ankiety-1-pojedynek", buzzer);
  await buzzer.getByRole("button", { name: "Wiem!" }).click();
  await expect(buzzer.getByRole("textbox")).toBeFocused();
  await miss(0);
  await miss(1);
  // Dwa kolejne pojedynki bez odpowiedzi oddają tablicę.
  await page.getByRole("button", { name: "Pomiń" }).click();
  await page.getByRole("button", { name: "Pomiń" }).click();
  await miss(2);
  const typing = await miss(3);
  await expect(page.getByLabel("Pudła: 2")).toBeVisible();
  await fits();
  await shot("ankiety-2-gra", typing);
  await miss(4);
  await expect(page.getByText(/^Przejęcie!/)).toBeVisible();
  const thief = await holder((x) => x.getByRole("button", { name: "Odpowiadam" }));
  await fits();
  await shot("ankiety-3-przejecie", thief);
  await miss(5);
  await expect(page.getByText(/zgarnia/)).toBeVisible();
  await expect(page.getByLabel("zakryta")).toHaveCount(0);
  await fits();
  await shot("ankiety-4-tablica", thief);
  await page.getByRole("button", { name: "Zakończ grę" }).click();
  await page.getByRole("button", { name: "Na pewno?" }).click();
  await expect(page.getByText("Łapcie za telefony")).toBeVisible();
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
      if (view?.game === "ankiety" && view.phase !== "reveal" && view.activeId === me)
        bot.emit("action", { type: "answer", step: view.step, text: "bardzo długa i błędna odpowiedź numer 40" }, () => {});
    });
    expect((await bot.emitWithAck("player:join", { code, name: `Długa ksywka${i}`, avatar: "radio" })).ok).toBe(true);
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

  await page.getByRole("button", { name: /Co ludzie/ }).click();
  await page.getByRole("button", { name: "Zaczynamy" }).click();
  await skip.click();
  for (let round = 1; round <= 5; round++) {
    await expect(page.getByText(`Runda ${round} z 5`)).toBeVisible();
    for (let i = 0; i < 3; i++) {
      await fits();
      await skip.click();
    }
    await expect(page.getByText(/zgarnia/)).toBeVisible();
    await fits();
    if (round === 5) await shot("ankiety-16");
    await skip.click();
  }
  await toRanking(page);
  await fits();
  bots.forEach((b) => b.close());
});
