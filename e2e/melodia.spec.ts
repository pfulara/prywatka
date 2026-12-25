import type { ClientToServer, PlayerState, ServerToClient } from "@imprezownia/shared";
import { expect, test } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import { botJoin, table, toRanking } from "./stol";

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

test("Co to za nuta: przy długich tytułach i pełnym stole ramki nie zmieniają rozmiaru", async ({ page, browser }) => {
  await page.route(/itunes\.apple\.com/, (r) =>
    r.fulfill({ body: tone(), contentType: "audio/wav", headers: { "access-control-allow-origin": "*" } }),
  );
  const { errors, shot, fits } = await table(page, browser, []);
  const code = (await page.getByTestId("code").textContent())!;
  const bots: Socket<ServerToClient, ClientToServer>[] = [];
  let round = -1;
  for (let i = 0; i < 16; i++) {
    const bot: (typeof bots)[number] = io("http://localhost:4100", { transports: ["websocket"], forceNew: true });
    bot.on("state", (s) => {
      const { view } = s as PlayerState;
      if (view?.game === "melodia") round = view.round;
    });
    expect((await botJoin(bot, code, `Gość ${i}`)).ok).toBe(true);
    bots.push(bot);
  }
  const skip = page.getByRole("button", { name: "Pomiń" });
  await page.getByRole("button", { name: "Co to za nuta?" }).click();
  await skip.click();
  await expect(page.getByText("Co puszczamy?")).toBeVisible();
  await skip.click();
  await expect(page.getByText("Cisza przy stole…")).toBeVisible();
  await skip.click();

  const frames = page.locator(".kineskop li");
  await expect(frames).toHaveCount(4);
  // Najdłuższe tytuły z listy, żeby wynik nie zależał od losowania.
  const longest = [
    "John Travolta & Olivia Newton-John – You're the One That I Want",
    "Bill Medley & Jennifer Warnes – (I've Had) The Time of My Life",
    "KC and the Sunshine Band – That's the Way (I Like It)",
    "Krzysztof Krawczyk & Edyta Bartosiewicz – Trudno tak",
  ];
  for (const [i, text] of longest.entries())
    await frames.nth(i).locator("span.break-words").evaluate((el, t) => void (el.firstChild!.nodeValue = t), text);
  // Układ bez skalowania i przejść, które ma poprawna odpowiedź.
  const sizes = () => frames.evaluateAll((all) => all.map((el) => [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight, (el as HTMLElement).offsetTop]));
  const before = await sizes();
  expect(new Set(before.map(([, height]) => height)).size).toBe(1);
  await fits();
  await shot("melodia-16-pytanie");

  // Prawie wszyscy na jedną odpowiedź, a na ostatnią nikt.
  for (const [i, bot] of bots.entries())
    expect((await bot.emitWithAck("action", { type: "answer", round, choice: i < 14 ? 0 : i - 13 })).ok).toBe(true);
  await expect(page.getByText("Poprawna odpowiedź")).toBeAttached();
  await expect(frames.nth(0).getByTestId("typy").locator("svg")).toHaveCount(14);
  await expect(frames.nth(3).getByTestId("typy").locator("svg")).toHaveCount(0);
  expect(await sizes()).toEqual(before);
  await fits();
  // Postacie stoją pod tytułem i nie wychodzą poza ramkę.
  const frame = (await frames.nth(0).boundingBox())!;
  const title = (await frames.nth(0).locator("span.break-words").boundingBox())!;
  const last = (await frames.nth(0).getByTestId("typy").locator("svg").last().boundingBox())!;
  expect(last.y).toBeGreaterThanOrEqual(title.y + title.height - 1);
  expect(last.x + last.width).toBeLessThanOrEqual(frame.x + frame.width);
  await shot("melodia-16-odpowiedz");
  bots.forEach((b) => b.close());
  expect(errors).toEqual([]);
});
