import { expect, test } from "@playwright/test";

test("przeglądarka testowa nie umie mówić, więc Wodzireja nie słychać", async ({ page, browser }) => {
  const other = await (await browser.newContext()).newPage();
  for (const p of [page, other]) {
    await p.goto("/");
    expect(await p.evaluate(() => "speechSynthesis" in window)).toBe(false);
  }
});
