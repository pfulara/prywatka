import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { table, toRanking } from "./stol";

const all: { name: string; film: string; url: string }[] = JSON.parse(
  readFileSync("packages/content/src/bajki.json", "utf8"),
);

/** Test nie zależy od cudzych serwerów; zrzuty pokazują prawdziwe rysunki. */
async function fakeImages(page: Page) {
  if (process.env.SHOTS) return;
  const body = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500"><rect width="300" height="500" fill="teal"/></svg>';
  await page.route(/wikimedia\.org|nocookie\.net/, (r) => r.fulfill({ contentType: "image/svg+xml", body }));
}

test("Postacie z bajek: dziesięć obrazków do rankingu", async ({ page, browser }) => {
  await fakeImages(page);
  const { phones, errors, shot, fits } = await table(page, browser, ["Ola", "Kuba"]);
  const skip = page.getByRole("button", { name: "Pomiń" });
  await fits();
  await shot("bajki-0-poczekalnia", phones[0]);
  await phones[0]!.getByRole("button", { name: "Zagrajmy: Postacie z bajek" }).click();
  await shot("bajki-1-zasady");
  await skip.click();
  for (let round = 1; round <= 10; round++) {
    await expect(page.getByText(`Postać ${round} z 10`)).toBeVisible();
    const image = page.getByRole("img", { name: "Postać z bajki" });
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    const src = await image.getAttribute("src");
    const { name, film } = all.find((p) => p.url === src)!;
    await fits();
    if (round <= 3) await shot(`bajki-2-pytanie-${round}`, phones[0]);
    const options = (p: Page) => p.locator("button[aria-pressed]");
    await expect(options(phones[0]!)).toHaveCount(3);
    await expect(options(phones[0]!).last()).toBeInViewport({ ratio: 1 });
    await options(phones[0]!).filter({ has: phones[0]!.getByText(name, { exact: true }) }).click();
    await options(phones[1]!).filter({ hasNot: phones[1]!.getByText(name, { exact: true }) }).first().click();
    await expect(phones[0]!.getByText("Dobrze!")).toBeVisible();
    await expect(phones[1]!.getByText("Pudło!")).toBeVisible();
    await expect(page.locator(".kineskop").getByText(film, { exact: true }).first()).toBeVisible();
    await fits();
    if (round === 1) await shot("bajki-3-odpowiedz", phones[1]);
    await skip.click();
  }
  await toRanking(page);
  expect(errors).toEqual([]);
});

test("Postacie z bajek: najdłuższe imiona się mieszczą, a brak obrazka nie psuje gry", async ({ page, browser }) => {
  await page.route(/wikimedia\.org|nocookie\.net/, (r) => r.abort());
  const { phones, shot, fits } = await table(page, browser, ["Ola", "Kuba"]);
  await phones[0]!.getByRole("button", { name: "Zagrajmy: Postacie z bajek" }).click();
  await page.getByRole("button", { name: "Pomiń" }).click();
  await expect(page.getByText("Obrazek się nie wczytał")).toBeVisible();
  const names = all.map((p) => p.name).sort((a, b) => b.length - a.length).slice(0, 3);
  for (const [i, name] of names.entries())
    await page.locator(".kineskop li span.break-words").nth(i).evaluate((el, x) => void (el.firstChild!.nodeValue = x), name);
  await fits();
  await shot("bajki-4-najdluzsze");
});
