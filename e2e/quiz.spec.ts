import { toLobby } from "./stol";
import { expect, test, type Page } from "@playwright/test";

const shots = process.env.SHOTS;
const shot = async (page: Page, name: string) => {
  if (!shots) return;
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${shots}/${name}.png` });
};

test("cztery telefony rozgrywają quiz do rankingu", async ({ browser }) => {
  const errors: string[] = [];
  const open = async (width: number, height: number, isMobile = false) => {
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile, hasTouch: isMobile });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    return page;
  };

  const tv = await open(1280, 720);
  await tv.goto("/");
  await shot(tv, "01-start");
  await tv.getByRole("button", { name: "Otwórz pokój" }).click();
  await expect(tv.getByTestId("code")).toHaveText(/^[A-Z]{4}$/);
  const code = (await tv.getByTestId("code").textContent())!;
  await shot(tv, "02-pusto");

  const phones: Page[] = [];
  for (const [i, name] of ["Ola", "Kuba", "Żółw Łukasz", "Grzegorz"].entries()) {
    const p = await open(390, 844, true);
    if (i === 0) {
      await p.goto("/");
      await shot(p, "03-start-telefon");
      await p.getByLabel("Kod z telewizora").fill(code.toLowerCase());
      await p.getByRole("button", { name: "Wchodzę" }).click();
    } else await p.goto(`/${code}`);
    await p.getByLabel("Twoja ksywka").fill(name);
    if (i === 0) await shot(p, "04-dolacz");
    await p.getByRole("button", { name: "Siadam do stołu" }).click();
    await expect(p.getByText(code)).toBeVisible();
    phones.push(p);
  }
  await expect(tv.getByRole("button", { name: /Usuń gracza/ })).toHaveCount(4);
  await shot(tv, "05-poczekalnia");
  await shot(phones[0]!, "06-gospodarz");

  await phones[0]!.getByRole("button", { name: "Zagrajmy: Quiz" }).click();
  await expect(tv.getByRole("heading", { name: "Quiz" })).toBeVisible();
  await shot(tv, "07-zasady");
  await tv.getByRole("button", { name: "Pomiń" }).click();

  for (let round = 1; round <= 10; round++) {
    await expect(tv.getByText(`Pytanie ${round} z 10`)).toBeVisible();
    if (round === 1) {
      await shot(phones[1]!, "08-pytanie-telefon");
      // Odświeżenie w trakcie pytania nie zabiera miejsca.
      await phones[2]!.reload();
    }
    for (const [i, p] of phones.entries()) {
      await p.locator("button[aria-pressed]").nth((i + round) % 4).click();
      if (round === 1 && i === 2) await shot(tv, "09-pytanie");
    }
    await expect(tv.getByText("Poprawna odpowiedź")).toBeAttached();
    if (round === 1) {
      await shot(tv, "10-odpowiedz");
      await shot(phones[0]!, "11-odpowiedz-telefon");
    }
    await tv.getByRole("button", { name: "Pomiń" }).click();
  }
  await expect(tv.getByRole("heading", { name: "Wyniki: Quiz" })).toBeVisible();
  await expect(phones[3]!.getByText(/^\d+\. miejsce$/)).toBeVisible();
  await shot(tv, "12a-wyniki-gry");
  await tv.getByRole("button", { name: "Ranking wieczoru" }).click();
  await expect(tv.getByRole("heading", { name: "Ranking wieczoru" })).toBeVisible();
  await expect(phones[3]!.getByText(/miejsce wieczoru$/)).toBeVisible();
  await shot(tv, "12-ranking");

  // Ekran po odświeżeniu wraca do tego samego pokoju.
  await tv.reload();
  await expect(tv.getByTestId("code")).toHaveText(code);
  await expect(tv.getByRole("heading", { name: "Ranking wieczoru" })).toBeVisible();

  // Usunięta osoba dowiaduje się o tym od razu.
  await tv.getByRole("button", { name: "Usuń gracza: Kuba" }).click();
  await tv.getByRole("button", { name: "Potwierdź usunięcie: Kuba" }).click();
  await expect(phones[1]!.getByText("Gospodarz zwolnił Twoje krzesło.")).toBeVisible();
  await toLobby(tv, [phones[0]!, phones[2]!]);

  expect(errors).toEqual([]);
});

test("zły kod pokoju daje czytelny komunikat", async ({ page }) => {
  await page.goto("/QQQQ");
  await expect(page.getByText("Nie ma takiego pokoju")).toBeVisible();
});
