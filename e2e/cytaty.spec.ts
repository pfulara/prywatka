import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { table, toRanking } from "./stol";

const quotes: { quote: string; title: string }[] = JSON.parse(readFileSync("packages/content/src/cytaty.json", "utf8"));

test("Cytaty z filmów: dziesięć cytatów do rankingu", async ({ page, browser }) => {
  const { phones, errors, shot, fits } = await table(page, browser, ["Ola", "Kuba"]);
  const skip = page.getByRole("button", { name: "Pomiń" });
  await fits();
  await shot("cytaty-0-poczekalnia", phones[0]);
  await phones[0]!.getByRole("button", { name: "Zagrajmy: Cytaty z filmów" }).click();
  await skip.click();
  for (let round = 1; round <= 10; round++) {
    await expect(page.getByText(`Cytat ${round} z 10`)).toBeVisible();
    await fits();
    const seen = (await page.locator(".kineskop h2").textContent())!;
    const { title } = quotes.find((q) => `„${q.quote}”` === seen)!;
    if (round === 1) await shot("cytaty-1-pytanie", phones[0]);
    const options = phones[0]!.locator("button[aria-pressed]");
    await expect(phones[0]!.getByText(seen)).toBeVisible();
    await options.filter({ has: phones[0]!.getByText(title, { exact: true }) }).click();
    await phones[1]!.locator("button[aria-pressed]").filter({ hasNot: phones[1]!.getByText(title, { exact: true }) }).first().click();
    await expect(phones[0]!.getByText("Dobrze!")).toBeVisible();
    await expect(phones[1]!.getByText("Pudło!")).toBeVisible();
    await fits();
    if (round === 1) await shot("cytaty-2-odpowiedz", phones[1]);
    await skip.click();
  }
  await toRanking(page);
  expect(errors).toEqual([]);
});

test("Cytaty z filmów: najdłuższy cytat i najdłuższe tytuły mieszczą się na ekranach", async ({ page, browser }) => {
  const { phones, shot, fits } = await table(page, browser, ["Ola", "Kuba"]);
  await phones[0]!.getByRole("button", { name: "Zagrajmy: Cytaty z filmów" }).click();
  await page.getByRole("button", { name: "Pomiń" }).click();
  await expect(page.getByText("Cytat 1 z 10")).toBeVisible();
  const longest = (all: string[]) => [...new Set(all)].sort((a, b) => b.length - a.length);
  const quote = `„${longest(quotes.map((q) => q.quote))[0]}”`;
  const titles = longest(quotes.map((q) => q.title)).slice(0, 4);
  await page.locator(".kineskop h2").evaluate((el, t) => void (el.firstChild!.nodeValue = t), quote);
  for (const [i, t] of titles.entries())
    await page.locator(".kineskop li span.break-words").nth(i).evaluate((el, x) => void (el.firstChild!.nodeValue = x), t);
  const buttons = phones[0]!.locator("button[aria-pressed]");
  await phones[0]!.locator("p.leading-snug").evaluate((el, t) => void (el.firstChild!.nodeValue = t), quote);
  for (const [i, t] of titles.entries())
    await buttons.nth(i).locator("span").last().evaluate((el, x) => void (el.firstChild!.nodeValue = x), t);
  await fits();
  await expect(buttons.last()).toBeInViewport({ ratio: 1 });
  await shot("cytaty-3-najdluzsze", phones[0]);
});
