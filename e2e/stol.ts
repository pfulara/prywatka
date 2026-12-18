import { AVATAR_IDS, type ClientToServer, type ServerToClient } from "@imprezownia/shared";
import type { Socket } from "socket.io-client";
import { expect, type Browser, type Page } from "@playwright/test";

const shots = process.env.SHOTS;

/** Ekran i prawdziwe telefony przy jednym stole; pierwszy telefon należy do gospodarza. */
export async function table(page: Page, browser: Browser, names: string[]) {
  const errors: string[] = [];
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/ekran");
  await expect(page.getByTestId("code")).toHaveText(/^[A-Z]{4}$/);
  const code = (await page.getByTestId("code").textContent())!;
  const phones: Page[] = [];
  for (const name of names) {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    await p.goto(`/${code}`);
    await p.getByLabel("Twoja ksywka").fill(name);
    await p.getByRole("button", { name: "Siadam do stołu" }).click();
    await expect(p.getByText("Siedzisz przy stole")).toBeVisible();
    phones.push(p);
  }
  for (const p of [page, ...phones]) p.on("pageerror", (e) => errors.push(e.message));
  return {
    phones,
    errors,
    async shot(name: string, phone?: Page) {
      if (!shots) return;
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${shots}/${name}-tv.png` });
      await phone?.screenshot({ path: `${shots}/${name}-telefon.png`, fullPage: true });
    },
    /** Obraz ani panel nie mogą wystawać poza telewizor. */
    async fits() {
      // Wjeżdżające elementy chwilowo wystają; liczy się układ po animacji.
      await page.evaluate(async () => {
        await Promise.all(
          document
            .getAnimations()
            .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
            .map((a) => a.finished.catch(() => {})),
        );
      });
      for (const box of [page.locator(".kineskop > div").first(), page.locator("aside")])
        expect(await box.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
    },
  };
}

/** Po grze: najpierw jej wyniki, potem ranking wieczoru. */
export async function toRanking(page: Page) {
  await expect(page.getByRole("heading", { name: /^Wyniki: / })).toBeVisible();
  await page.getByRole("button", { name: "Ranking wieczoru" }).click();
  await expect(page.getByRole("heading", { name: "Ranking wieczoru" })).toBeVisible();
}

/** Z rankingu wieczoru wszyscy wracają do poczekalni. */
export async function toLobby(page: Page, phones: Page[] = []) {
  await page.getByRole("button", { name: "Do poczekalni" }).click();
  await expect(page.getByRole("heading", { name: "Łapcie za telefony" })).toBeVisible();
  for (const p of phones) await expect(p.getByText("Siedzisz przy stole")).toBeVisible();
}

/** Bot siada przy stole z pierwszą wolną postacią. */
export async function botJoin(bot: Socket<ServerToClient, ClientToServer>, code: string, name: string) {
  const check = await bot.emitWithAck("room:check", { code });
  const taken: string[] = check.ok ? check.takenAvatars : [];
  const avatar = AVATAR_IDS.find((a) => !taken.includes(a))!;
  return bot.emitWithAck("player:join", { code, name, avatar });
}
