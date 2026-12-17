import type { ClientToServer, PlayerState, ServerToClient } from "@imprezownia/shared";
import { expect, test } from "@playwright/test";
import { toRanking } from "./stol";
import { io, type Socket } from "socket.io-client";

const shots = process.env.SHOTS;

test("16 osób mieści się na ekranie i telefonie", async ({ page, browser }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/ekran");
  await expect(page.getByTestId("code")).toHaveText(/^[A-Z]{4}$/);
  const code = (await page.getByTestId("code").textContent())!;

  // Prawdziwy, niski telefon w roli gospodarza.
  const ctx = await browser.newContext({ viewport: { width: 375, height: 600 }, isMobile: true, hasTouch: true });
  const phone = await ctx.newPage();
  await phone.goto(`/${code}`);
  await phone.getByLabel("Twoja ksywka").fill("Gospodarz");
  await phone.getByRole("button", { name: "Siadam do stołu" }).click();

  const bots: Socket<ServerToClient, ClientToServer>[] = [];
  for (let i = 0; i < 15; i++) {
    const bot: (typeof bots)[number] = io("http://localhost:4100", { transports: ["websocket"], forceNew: true });
    bot.on("state", (s) => {
      const { view } = s as PlayerState;
      if (view?.phase === "question" && view.myChoice === null)
        bot.emit("action", { round: view.round, choice: (i + view.round) % 4 }, () => {});
    });
    const r = await bot.emitWithAck("player:join", { code, name: `Szesnastka ${i}`, avatar: "kaseta" });
    expect(r.ok).toBe(true);
    bots.push(bot);
  }
  await expect(page.getByRole("button", { name: /Usuń gracza/ })).toHaveCount(16);
  await page.getByRole("button", { name: "Quiz" }).click();
  await page.getByRole("button", { name: "Pomiń" }).click();
  await expect(page.getByText("Pytanie 1 z 10")).toBeVisible();

  // Wszystkie odpowiedzi muszą być widoczne bez przewijania.
  const answers = phone.locator("button[aria-pressed]");
  await expect(answers).toHaveCount(4);
  await expect(answers.last()).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(800);
  if (shots) await phone.screenshot({ path: `${shots}/20-niski-telefon.png` });

  for (let round = 1; round <= 10; round++) {
    await expect(page.getByText(`Pytanie ${round} z 10`)).toBeVisible();
    await answers.first().click();
    await expect(page.getByText("Poprawna odpowiedź")).toBeAttached();
    if (round === 1 && shots) {
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${shots}/21-odpowiedz-16.png` });
    }
    await page.getByRole("button", { name: "Pomiń" }).click();
  }
  await toRanking(page);
  await page.waitForTimeout(3000);
  await expect(page.getByRole("heading", { name: "Ranking wieczoru" })).toBeInViewport({ ratio: 1 });
  const picture = (await page.locator(".kineskop").boundingBox())!;
  for (const row of await page.locator(".kineskop ol > li").all()) {
    const box = (await row.boundingBox())!;
    expect(box.y).toBeGreaterThan(picture.y);
    expect(box.y + box.height).toBeLessThan(picture.y + picture.height);
  }
  if (shots) await page.screenshot({ path: `${shots}/22-ranking-16.png` });
  bots.forEach((b) => b.close());
});
