import { expect, test, type Page } from "@playwright/test";
import { table, toRanking } from "./stol";

test("Kalambury: rysunek trafia na ekran, a punkt do osoby, która wpisze hasło", async ({ page, browser }) => {
  const { phones, errors, shot, fits } = await table(page, browser, ["Ola", "Kuba", "Grzegorz"]);
  await fits();
  await shot("kalambury-0-poczekalnia", phones[0]);
  await phones[0]!.getByRole("button", { name: "Zagrajmy: Kalambury" }).click();
  await shot("kalambury-1-zasady");
  await page.getByRole("button", { name: "Pomiń" }).click();

  const lines = page.locator(".kineskop polyline");
  const line = async (p: Page, from: [number, number], to: [number, number]) => {
    const box = (await p.getByTestId("kartka").boundingBox())!;
    const at = ([x, y]: [number, number]) => [box.x + x * box.width, box.y + y * box.height] as const;
    await p.mouse.move(...at(from));
    await p.mouse.down();
    await p.mouse.move(...at(to), { steps: 15 });
    await p.mouse.up();
  };

  for (let round = 1; round <= 6; round++) {
    await expect(page.getByText(`Rysunek ${round} z 6`)).toBeVisible();
    await expect(lines).toHaveCount(0);
    await expect.poll(async () => (await Promise.all(phones.map((p) => p.getByTestId("kartka").count()))).join("")).toMatch(/^0*10*$/);
    const counts = await Promise.all(phones.map((p) => p.getByTestId("kartka").count()));
    const drawer = phones[counts.indexOf(1)]!;
    const other = phones[counts.indexOf(0)]!;
    await expect(drawer.getByLabel("Co to jest?")).toHaveCount(0);
    const word = (await drawer.getByText(/^Narysuj:/).textContent())!.replace("Narysuj: ", "");

    await line(drawer, [0.2, 0.8], [0.5, 0.2]);
    await drawer.getByRole("button", { name: "Kolor czerwony" }).click();
    await line(drawer, [0.5, 0.2], [0.8, 0.8]);
    await line(drawer, [0.2, 0.8], [0.8, 0.8]);
    await expect(lines).toHaveCount(3);
    if (round === 1) {
      await shot("kalambury-2-rysunek", drawer);
      await drawer.getByRole("button", { name: "Cofnij" }).click();
      await expect(lines).toHaveCount(2);
      // Odświeżenie telefonu nie kasuje rysunku.
      await drawer.reload();
      await expect(drawer.getByTestId("kartka").locator("polyline")).toHaveCount(2);
      await line(drawer, [0.1, 0.1], [0.3, 0.1]);
      await expect(lines).toHaveCount(3);
      const sent = () => lines.last().getAttribute("points");
      const local = await drawer.getByTestId("kartka").locator("polyline").last().getAttribute("points");
      await expect.poll(sent).toBe(local);
      await drawer.getByRole("button", { name: "Czyść" }).click();
      await drawer.getByRole("button", { name: "Na pewno?" }).click();
      await expect(lines).toHaveCount(0);
    }
    const guess = async (text: string) => {
      await other.getByLabel("Co to jest?").fill(text);
      await other.getByRole("button", { name: "Zgaduję" }).click();
    };
    await guess("coś zupełnie innego");
    await expect(other.getByText("„coś zupełnie innego” to nie to. Próbuj dalej!")).toBeVisible();
    await expect(page.locator(".kineskop").getByText("coś zupełnie innego")).toBeVisible();
    await expect(drawer.getByText("coś zupełnie innego")).toBeVisible();
    if (round === 1) await shot("kalambury-2b-strzal", other);
    // Wielkie litery i brak polskich znaków nie przeszkadzają.
    await guess(word.toUpperCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("Ł", "L"));
    await expect(page.getByText(/^Punkt dla: /)).toBeVisible();
    await expect(other.getByText("Hasło:")).toBeVisible();
    await fits();
    if (round === 2) await shot("kalambury-3-punkt", other);
    await page.getByRole("button", { name: "Pomiń" }).click();
  }
  await toRanking(page);
  await fits();
  await shot("kalambury-4-ranking");
  expect(errors).toEqual([]);
});
