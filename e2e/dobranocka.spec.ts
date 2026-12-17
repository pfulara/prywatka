import type { ClientToServer, PlayerState, ServerToClient } from "@imprezownia/shared";
import { expect, test } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import { table, toRanking } from "./stol";

test("Po dobranocce: sędzia wybiera kartę, a punkt trafia do autora", async ({ page, browser }) => {
  const { phones, errors, shot, fits } = await table(page, browser, ["Ola", "Kuba", "Grzegorz"]);
  await fits();
  await shot("dobranocka-0-poczekalnia", phones[0]);
  await phones[0]!.getByRole("button", { name: "Zagrajmy: Po dobranocce 18+" }).click();
  await expect(page.getByRole("heading", { name: "Po dobranocce 18+" })).toBeVisible();
  await shot("dobranocka-1-zasady");
  await page.getByRole("button", { name: "Pomiń" }).click();
  for (let round = 1; round <= 6; round++) {
    await expect(page.getByText(`Runda ${round} z 6`)).toBeVisible();
    const cards = (p: (typeof phones)[number]) => p.locator("button[aria-pressed]");
    await expect.poll(async () => (await Promise.all(phones.map((p) => cards(p).count()))).sort().join()).toBe("0,7,7");
    const counts = await Promise.all(phones.map((p) => cards(p).count()));
    const judge = phones[counts.indexOf(0)]!;
    const others = phones.filter((p) => p !== judge);
    if (round === 1) await shot("dobranocka-2-karty", others[0]);
    for (const p of others) {
      await cards(p).nth(round).click();
      await p.getByRole("button", { name: "Gram tę kartę" }).click();
    }
    await expect(cards(judge)).toHaveCount(2);
    await fits();
    if (round === 1) await shot("dobranocka-3-sad", judge);
    await cards(judge).first().click();
    await judge.getByRole("button", { name: "Ta wygrywa" }).click();
    await expect(judge.getByText(/^Punkt dla: /)).toBeVisible();
    await fits();
    if (round === 1) await shot("dobranocka-4-wynik", judge);
    await page.getByRole("button", { name: "Pomiń" }).click();
  }
  await toRanking(page);
  await fits();
  await shot("dobranocka-5-ranking");
  expect(errors).toEqual([]);
});

test("Po dobranocce: 15 kart mieści się na ekranie", async ({ page, browser }) => {
  const { shot, fits } = await table(page, browser, []);
  const code = (await page.getByTestId("code").textContent())!;
  const bots: Socket<ServerToClient, ClientToServer>[] = [];
  for (let i = 0; i < 16; i++) {
    const bot: (typeof bots)[number] = io("http://localhost:4100", { transports: ["websocket"], forceNew: true });
    bot.on("state", (s) => {
      const { view, me } = s as PlayerState;
      if (view?.game !== "dobranocka" || view.phase !== "pick" || view.myCard || view.judgeId === me) return;
      // Najdłuższe karty to najgorszy przypadek dla układu.
      const card = [...view.hand].sort((a, b) => b.text.length - a.text.length)[0]!;
      bot.emit("action", { type: "play", round: view.round, cardId: card.id }, () => {});
    });
    expect((await bot.emitWithAck("player:join", { code, name: `Gość ${i + 1}`, avatar: "radio" })).ok).toBe(true);
    bots.push(bot);
  }
  await page.getByRole("button", { name: /Po dobranocce/ }).click();
  await page.getByRole("button", { name: "Pomiń" }).click();
  for (let round = 1; round <= 10; round++) {
    await expect(page.getByText(`Runda ${round} z 10`)).toBeVisible();
    await expect(page.locator(".kineskop li")).toHaveCount(15);
    await fits();
    if (round === 1) await shot("dobranocka-16");
    await page.getByRole("button", { name: "Pomiń" }).click();
    await page.getByRole("button", { name: "Pomiń" }).click();
  }
  await toRanking(page);
  await fits();
  bots.forEach((b) => b.close());
});
