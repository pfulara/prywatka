import type { ClientToServer, PlayerState, ServerToClient } from "@imprezownia/shared";
import { expect, test } from "@playwright/test";
import { toRanking } from "./stol";
import { io, type Socket } from "socket.io-client";

const shots = process.env.SHOTS;

for (const bots of [2, 15])
  test(`Ściema przy stole na ${bots + 1} osób`, async ({ page, browser }) => {
    const errors: string[] = [];
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/ekran");
    await expect(page.getByTestId("code")).toHaveText(/^[A-Z]{4}$/);
    const code = (await page.getByTestId("code").textContent())!;

    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
    const phone = await ctx.newPage();
    for (const p of [page, phone]) p.on("pageerror", (e) => errors.push(e.message));
    const shot = async (name: string) => {
      if (!shots) return;
      await page.waitForTimeout(2300);
      await page.screenshot({ path: `${shots}/sciema-${bots + 1}-${name}-tv.png` });
      await phone.screenshot({ path: `${shots}/sciema-${bots + 1}-${name}-telefon.png` });
    };
    /** Obraz nie może wystawać poza telewizor. */
    const fits = async () => {
      const over = await page.locator(".kineskop > div").first().evaluate((el) => el.scrollHeight - el.clientHeight);
      expect(over).toBeLessThanOrEqual(1);
      const aside = await page.locator("aside").evaluate((el) => el.scrollHeight - el.clientHeight);
      expect(aside).toBeLessThanOrEqual(1);
    };

    await phone.goto(`/${code}`);
    await phone.getByLabel("Twoja ksywka").fill("Gospodarz");
    await phone.getByRole("button", { name: "Siadam do stołu" }).click();
    await expect(phone.getByText("Siedzisz przy stole")).toBeVisible();

    const sockets: Socket<ServerToClient, ClientToServer>[] = [];
    for (let i = 0; i < bots; i++) {
      const bot: (typeof sockets)[number] = io("http://localhost:4100", { transports: ["websocket"], forceNew: true });
      bot.on("state", (s) => {
        const { view } = s as PlayerState;
        if (view?.game !== "sciema") return;
        const { round } = view;
        if (view.phase === "write" && view.myLie === null)
          bot.emit("action", { type: "lie", round, text: `bardzo długa i zawiła ściema nr ${i + 1}` }, () => {});
        if (view.phase === "vote" && view.myVote === null) {
          const n = view.options.length;
          const option = (i + round) % n === view.myOption ? (i + round + 1) % n : (i + round) % n;
          bot.emit("action", { type: "vote", round, option }, () => {});
        }
      });
      const r = await bot.emitWithAck("player:join", { code, name: `Gość ${i + 1}`, avatar: "kaseta" });
      expect(r.ok).toBe(true);
      sockets.push(bot);
    }
    await expect(page.getByRole("button", { name: /Usuń gracza/ })).toHaveCount(bots + 1);
    await fits();
    await shot("0-poczekalnia");
    await phone.getByRole("button", { name: "Zagrajmy: Ściema" }).click();
    await expect(page.getByRole("heading", { name: "Ściema" })).toBeVisible();
    await shot("1-zasady");
    await page.getByRole("button", { name: "Pomiń" }).click();

    for (let round = 1; round <= 5; round++) {
      await expect(page.getByText(`Runda ${round} z 5`)).toBeVisible();
      await expect(phone.getByLabel("Twoja ściema")).toHaveValue("");
      await phone.getByLabel("Twoja ściema").fill(`moja ściema ${round}`);
      if (round === 1) await shot("2-zmyslanie");
      await phone.getByRole("button", { name: "Wciskam kit" }).click();
      await expect(page.getByText("Co jest prawdą?")).toBeVisible();
      await expect(phone.getByRole("button", { name: /To Twoja ściema/ })).toBeDisabled();
      await fits();
      if (round === 1) await shot("3-glosowanie");
      await phone.locator("button[aria-pressed]:enabled").first().click();
      await expect(page.getByText("Cała prawda")).toBeVisible();
      await expect(phone.getByText(/^Razem:/)).toBeVisible();
      await fits();
      if (round === 1) await shot("4-prawda");
      await page.getByRole("button", { name: "Pomiń" }).click();
    }
    await toRanking(page);
    await fits();
    await shot("5-ranking");
    sockets.forEach((s) => s.close());
    expect(errors).toEqual([]);
  });
