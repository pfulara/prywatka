import { expect, test } from "@playwright/test";
import type { ClientToServer, PlayerState, ServerToClient } from "@imprezownia/shared";
import { io, type Socket } from "socket.io-client";
import { table, toRanking } from "./stol";

test("Na oko: strzały z telefonów, prawda i ranking", async ({ page, browser }) => {
  const { phones, errors, shot, fits } = await table(page, browser, ["Ola", "Kuba", "Grzegorz"]);
  const skip = page.getByRole("button", { name: "Pomiń" });
  await fits();
  await shot("naoko-0-poczekalnia");
  await phones[0]!.getByRole("button", { name: "Zagrajmy: Na oko" }).click();
  await skip.click();
  for (let round = 1; round <= 8; round++) {
    await expect(page.getByText(`Pytanie ${round} z 8`)).toBeVisible();
    await fits();
    for (const [i, p] of phones.entries()) {
      const input = p.getByLabel(/Twój strzał/);
      await input.fill(["12000 szt.", "1990", "300"][i]!);
      if (i === 0) await expect(input).toHaveValue(/^12\s000$/);
      if (i === 0 && round === 1) await shot("naoko-1-pytanie", p);
      await p.getByRole("button", { name: "Strzelam" }).click();
      if (i === 0) await expect(p.getByText("Zapisane. Czekamy na resztę.")).toBeVisible();
    }
    await expect(page.getByText("+1000").or(page.getByText("+1500")).first()).toBeVisible();
    await fits();
    if (round === 1) await shot("naoko-2-prawda", phones[1]);
    await skip.click();
  }
  await toRanking(page);
  await fits();
  await shot("naoko-3-ranking");
  expect(errors).toEqual([]);
});

test("Na oko mieści 16 długich strzałów", async ({ page, browser }) => {
  const { shot, fits } = await table(page, browser, []);
  const code = (await page.getByTestId("code").textContent())!;
  const bots: Socket<ServerToClient, ClientToServer>[] = [];
  for (let i = 0; i < 16; i++) {
    const bot: (typeof bots)[number] = io("http://localhost:4100", { transports: ["websocket"], forceNew: true });
    bot.on("state", (s) => {
      const { view } = s as PlayerState;
      if (view?.game === "naoko" && view.phase === "question" && view.myGuess === null)
        bot.emit("action", { round: view.round, guess: 999_999_999_900 + i }, () => {});
    });
    expect((await bot.emitWithAck("player:join", { code, name: `Długa ksywka${i}`, avatar: "radio" })).ok).toBe(true);
    bots.push(bot);
  }
  await page.getByRole("button", { name: /Na oko/ }).click();
  const skip = page.getByRole("button", { name: "Pomiń" });
  await skip.click();
  for (let round = 1; round <= 8; round++) {
    await expect(page.getByText(`Pytanie ${round} z 8`)).toBeVisible();
    await expect(page.getByText("+1000")).toBeVisible();
    await fits();
    if (round === 1) await shot("naoko-16");
    await skip.click();
  }
  await toRanking(page);
  bots.forEach((b) => b.close());
});
