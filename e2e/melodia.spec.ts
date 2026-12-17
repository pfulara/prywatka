import { expect, test } from "@playwright/test";
import { table, toRanking } from "./stol";

/** 30 s cichego tonu jako WAV, żeby test nie zależał od serwerów Apple. */
function tone() {
  const rate = 8000;
  const n = rate * 30;
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.sin(i / 4) * (i > rate * 12 && i < rate * 16 ? 9000 : 900), 44 + i * 2);
  return b;
}

test("Co to za nuta: głosowanie, osiem sekund utworu i ranking", async ({ page, browser }) => {
  // Zapisujemy, co i jak długo naprawdę zagrało.
  await page.addInitScript(() => {
    const played: number[][] = [];
    Object.assign(window, { played });
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      played.push(a as number[]);
      return start.apply(this, a);
    };
  });
  await page.route(/itunes\.apple\.com/, (r) =>
    r.fulfill({ body: tone(), contentType: "audio/wav", headers: { "access-control-allow-origin": "*" } }),
  );
  const { phones, errors, shot, fits } = await table(page, browser, ["Ola", "Kuba"]);
  const skip = page.getByRole("button", { name: "Pomiń" });
  await fits();
  await shot("melodia-0-poczekalnia", phones[0]);
  await phones[0]!.getByRole("button", { name: "Zagrajmy: Co to za nuta?" }).click();
  await skip.click();

  const vote = async (name: string) => {
    for (const p of phones) await p.getByRole("button", { name, exact: true }).click();
  };
  await expect(page.getByText("Co puszczamy?")).toBeVisible();
  await fits();
  await phones[0]!.getByRole("button", { name: "Disco polo", exact: true }).click();
  await shot("melodia-1-glosowanie", phones[0]);
  await phones[1]!.getByRole("button", { name: "Disco polo", exact: true }).click();

  for (let round = 1; round <= 10; round++) {
    if (round === 6) {
      await expect(page.getByText("Zmiana płyty!")).toBeVisible();
      await expect(phones[0]!.getByRole("button", { name: "Disco polo", exact: true })).toHaveCount(0);
      await vote("Z filmów");
    }
    await expect(page.getByText(`Piosenka ${round} z 10`)).toBeVisible();
    await expect(page.getByText("Cisza przy stole…")).toBeVisible();
    if (round === 1) {
      await fits();
      // Pierwsze pytanie czeka na zegar: fragment wczytuje się i rusza sam.
      await expect(page.locator("main li").first()).toBeVisible();
      const played = () => page.evaluate(() => (window as unknown as { played: number[][] }).played);
      await expect.poll(async () => (await played()).length).toBe(1);
      // Osiem sekund obejmujących głośny odcinek od 12. do 16. sekundy.
      const [, from, length] = (await played())[0]!;
      expect(from).toBeGreaterThanOrEqual(8);
      expect(from).toBeLessThanOrEqual(12);
      expect(length).toBe(8);
      await shot("melodia-2-pytanie", phones[0]);
    } else await skip.click();
    for (const [i, p] of phones.entries()) await p.locator("button[aria-pressed]").nth((i + round) % 4).click();
    await expect(page.getByText("Poprawna odpowiedź")).toBeAttached();
    await fits();
    if (round === 1) await shot("melodia-3-odpowiedz", phones[0]);
    await skip.click();
  }
  await toRanking(page);
  await fits();
  await shot("melodia-4-ranking");
  expect(errors).toEqual([]);
});
