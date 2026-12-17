import { expect, test, type Page } from "@playwright/test";
import { table, toRanking } from "./stol";

test("Szpieg: kartki, pytania po kolei, wskazanie szpiega i wpisane miejsce", async ({ page, browser }) => {
  const { phones, errors, shot, fits } = await table(page, browser, ["Ola", "Kuba", "Grzegorz"]);
  const host = phones[0]!;
  await host.getByRole("button", { name: "Zagrajmy: Szpieg" }).click();
  await shot("szpieg-0-zasady");
  await fits();
  await page.getByRole("button", { name: "Pomiń" }).click();

  /** Podgląda wszystkie kartki i zwraca telefon szpiega. */
  const peek = async () => {
    const spies: Page[] = [];
    for (const p of phones) {
      await expect(p.getByRole("button", { name: /Znam miejsce|Wiem, kto/ })).toHaveCount(0);
      await p.getByRole("button", { name: /Twoja kartka/ }).click();
      if (await p.getByRole("button", { name: "Znam miejsce" }).count()) spies.push(p);
      else await expect(p.getByRole("button", { name: "Wiem, kto jest szpiegiem" })).toBeVisible();
    }
    expect(spies).toHaveLength(1);
    return spies[0]!;
  };

  const spy = await peek();
  const loyal = phones.find((p) => p !== spy)!;
  await shot("szpieg-1-pytanie", spy);
  if (process.env.SHOTS) await shot("szpieg-1b-pytanie", host);
  const asked: string[] = [];
  for (let i = 0; i < 3; i++) {
    const who = (await page.getByText(/^Odpowiada /).textContent())!;
    asked.push(who);
    await host.getByRole("button", { name: "Dalej" }).click();
    await expect(page.getByText(who)).toHaveCount(0);
  }
  expect(new Set(asked).size).toBe(3);
  for (const p of phones.slice(1)) await expect(p.getByRole("button", { name: "Dalej" })).toHaveCount(0);

  // Osoba z miejscem wskazuje na telefonie kogoś, kto szpiegiem nie jest.
  await loyal.getByRole("button", { name: "Wiem, kto jest szpiegiem" }).click();
  await loyal.getByRole("button", { name: "Na pewno?" }).click();
  await expect(page.getByText("Wiem, kto jest szpiegiem!")).toBeVisible();
  await expect(page.getByText(/Wskazuje tę osobę na telefonie/)).toBeVisible();
  await fits();
  const suspects = loyal.getByRole("group", { name: "Podejrzani" }).getByRole("button");
  await expect(suspects).toHaveCount(2);
  await shot("szpieg-2-zgaduje", loyal);
  const spyName = (await spy.locator("header p").first().textContent())!;
  await suspects.filter({ hasNotText: spyName }).click();
  await loyal.getByRole("button", { name: "To szpieg" }).click();
  await expect(page.getByText(/Pudło, −1 punkt/)).toBeVisible();
  await expect(page.getByText("Miejsce", { exact: true })).toBeVisible();
  await fits();
  await shot("szpieg-4-wynik", host);

  await host.getByRole("button", { name: "Nowa runda" }).click();
  await expect(page.getByText("Runda 2")).toBeVisible();
  const spy2 = await peek();
  await spy2.getByRole("button", { name: "Znam miejsce" }).click();
  await spy2.getByRole("button", { name: "Na pewno?" }).click();
  await expect(page.getByText(/i znam miejsce!/)).toBeVisible();
  await spy2.getByLabel(/Co to za miejsce/).fill("coś innego");
  if (process.env.SHOTS) await shot("szpieg-5-miejsce", spy2);
  await spy2.getByRole("button", { name: "To tutaj" }).click();
  await expect(page.getByText(/Pudło, −1 punkt/)).toBeVisible();
  // Gospodarz może zaliczyć odpowiedź, której gra nie rozpoznała.
  await host.getByRole("button", { name: "„coś innego” to to samo, zalicz" }).click();
  await expect(page.getByText(/Trafienie, \+1 punkt/)).toBeVisible();

  await host.getByRole("button", { name: "Nowa runda" }).click();
  await expect(page.getByText("Runda 3")).toBeVisible();
  const spy3 = await peek();
  const place3 = (await phones.find((p) => p !== spy3)!.locator("[aria-expanded=true] .font-display").textContent())!;
  await spy3.getByRole("button", { name: "Znam miejsce" }).click();
  await spy3.getByRole("button", { name: "Na pewno?" }).click();
  await spy3.getByLabel(/Co to za miejsce/).fill(place3.toLowerCase());
  await spy3.getByRole("button", { name: "To tutaj" }).click();
  await expect(page.getByText(/Trafienie, \+1 punkt/)).toBeVisible();
  await host.getByRole("button", { name: "Koniec, pokaż wyniki" }).click();
  await toRanking(page);
  await fits();
  expect(errors).toEqual([]);
});
