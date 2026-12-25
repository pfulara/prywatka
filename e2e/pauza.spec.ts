import { expect, test } from "@playwright/test";
import { table } from "./stol";

test("gospodarz pauzuje grę, a wszyscy widzą pauzę i stojący zegar", async ({ page, browser }) => {
  const { phones, errors, shot } = await table(page, browser, ["Ola", "Kuba"]);
  const [host, guest] = phones as [typeof page, typeof page];
  await host.getByRole("button", { name: "Zagrajmy: Quiz" }).click();
  await page.getByRole("button", { name: "Pomiń" }).click();
  await expect(page.getByText("Pytanie 1 z 10")).toBeVisible();

  await host.getByRole("button", { name: "Pauza" }).click();
  for (const p of [page, host, guest]) await expect(p.getByRole("alertdialog", { name: "Gra spauzowana" })).toBeVisible();
  await expect(guest.getByRole("button", { name: "Wznów grę" })).toHaveCount(0);
  await expect(host.getByRole("button", { name: "Wznów grę" })).toBeVisible();
  // Pod spodem nic nie da się kliknąć.
  const skip = page.getByRole("button", { name: "Pomiń" });
  expect(await skip.evaluate((b) => !!b.closest("[inert]"))).toBe(true);
  await expect(skip.click({ timeout: 1000 })).rejects.toThrow();
  await shot("pauza", guest);

  const clock = () => page.locator(".kineskop .tabular-nums").first().textContent();
  const frozen = await clock();
  await page.waitForTimeout(2500);
  expect(await clock()).toBe(frozen);

  await page.getByRole("button", { name: "Wznów grę" }).click();
  for (const p of [page, host, guest]) await expect(p.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.getByText("Pytanie 1 z 10")).toBeVisible();
  await expect.poll(clock).not.toBe(frozen);
  expect(errors).toEqual([]);
});
