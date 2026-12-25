import { expect, test } from "@playwright/test";

const shots = process.env.SHOTS;

test("status pokazuje same liczby, a przy awarii serwera nie udaje aktualnych", async ({ page }) => {
  let up = true;
  await page.route("**/status", (route) => {
    if (new URL(route.request().url()).port !== "4100") return route.continue();
    return up ? route.continue() : route.abort();
  });
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/status");
  const values = page.locator("dd");
  await expect(values).toHaveText([/^\d+$/, /^\d+$/]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  if (shots) await page.screenshot({ path: `${shots}/status.png` });

  up = false;
  await expect(page.getByText("Serwer gry nie odpowiada")).toBeVisible({ timeout: 10_000 });
  await expect(values).toHaveText(["–", "–"]);
  up = true;
  await expect(values).toHaveText([/^\d+$/, /^\d+$/], { timeout: 10_000 });
});
