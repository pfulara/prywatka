import { expect, test } from "@playwright/test";

const shots = process.env.SHOTS;

test("strona główna skaluje się z telewizorem i mieści bez przewijania", async ({ page }) => {
  await page.goto("/");
  // Gość, który wraca do pokoju, widzi dodatkowy odnośnik, więc to najwyższy wariant.
  await page.evaluate(() => localStorage.setItem("imprezownia:ekran", JSON.stringify({ code: "KRZK", token: "x".repeat(20) })));
  const share = async (width: number, height: number) => {
    await page.setViewportSize({ width, height });
    await page.reload();
    await expect(page.getByRole("link", { name: "Wróć do pokoju KRZK" })).toBeVisible();
    if (shots) {
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${shots}/start-${width}x${height}.png` });
    }
    const over = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const box = (await page.getByRole("heading", { name: "Jak to działa?" }).locator("..").boundingBox())!;
    return { over, share: box.width / width };
  };
  const base = await share(1280, 720);
  expect(base.over).toBeLessThanOrEqual(1);
  for (const [w, h] of [[1920, 1080], [2560, 1440], [3840, 2160]] as const) {
    const big = await share(w, h);
    expect(big.over, `${w}x${h}`).toBeLessThanOrEqual(1);
    expect(big.share).toBeCloseTo(base.share, 2);
  }
  expect((await share(1920, 950)).over).toBeLessThanOrEqual(1);

  // Na telefonie i w małym oknie tekst ma zwykły rozmiar.
  for (const [width, height] of [[375, 667], [960, 540]] as const) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe("16px");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});
