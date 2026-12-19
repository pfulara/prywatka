import { readFileSync } from "node:fs";
import type { ClientToServer, ServerToClient } from "@imprezownia/shared";
import { expect, test, type Page } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import { botJoin, table, toRanking } from "./stol";

const read = (name: string) => JSON.parse(readFileSync(`packages/content/src/${name}.json`, "utf8"));
const PHRASES: string[] = [
  ...read("emotki").map((x: { answer: string }) => x.answer),
  ...read("kalambury").map((x: { word: string }) => x.word),
].map((x: string) => x.toLocaleUpperCase("pl"));

/** Czyja tura: telefon z klawiaturą. */
async function active(phones: Page[]) {
  let who: Page | undefined;
  await expect
    .poll(async () => {
      who = undefined;
      for (const p of phones) if (await p.getByRole("button", { name: "Znam hasło!" }).count()) who = who ? undefined : p;
      return !!who;
    })
    .toBe(true);
  return who!;
}
const solve = async (p: Page, text: string) => {
  await p.getByRole("button", { name: "Znam hasło!" }).click();
  await p.getByRole("textbox").fill(text);
  await p.getByRole("button", { name: "Zgaduję" }).click();
};

test("Litera po literze: litery, pudło, odpadnięcie i punkty", async ({ page, browser }) => {
  const { phones, errors, shot, fits } = await table(page, browser, ["Ola", "Kuba", "Grzegorz"]);
  const host = phones[0]!;
  await fits();
  await host.getByRole("button", { name: "Zagrajmy: Litera po literze" }).click();
  await expect(page.getByRole("heading", { name: "Litera po literze" })).toBeVisible();
  await fits();
  await shot("litera-0-zasady");
  await page.getByRole("button", { name: "Pomiń" }).click();

  for (let round = 1; round <= 5; round++) {
    await expect(page.getByText(`Hasło ${round} z 5`)).toBeVisible();
    if (round === 1) {
      const p = await active(phones);
      await p.setViewportSize({ width: 375, height: 600 });
      await expect(p.getByRole("button", { name: "Znam hasło!" })).toBeInViewport({ ratio: 1 });
      await solve(p, "zupełnie złe hasło");
      await expect(p.getByText("Odpadasz")).toBeVisible();
      await expect(page.getByText(/^Poza grą/)).toBeVisible();
    }
    // Litery odsłaniają hasło, aż zostanie jedno pasujące z całej puli.
    let word: string | undefined;
    let shown = false;
    for (const letter of "QAIEOWRNZKTSYCLPDUMŁJBGH") {
      const p = await active(phones);
      const cells = (await p.locator("p[aria-hidden]").innerText()).replace(/\s+/g, " ").replaceAll("＿", "_").trim();
      const seen = new Set(cells.replace(/[^\p{L}]/gu, ""));
      const missed = new Set(await page.getByRole("list", { name: "Nie ma w haśle" }).getByRole("listitem").allTextContents());
      const fit = PHRASES.filter(
        (x) =>
          x.length === cells.length &&
          [...x].every((c, i) => (cells[i] === "_" ? /\p{L}/u.test(c) && !seen.has(c) && !missed.has(c) : cells[i] === c)),
      );
      if (new Set(fit).size === 1) word = fit[0];
      if (round === 1 && missed.size && seen.size >= 2 && !shown) {
        shown = true;
        await fits();
        await shot("litera-1-gra", p);
      }
      // W pierwszym haśle najpierw musi być widać trafienia i pudło.
      if (word && (round > 1 || shown)) break;
      await p.getByRole("button", { name: `Litera ${letter}`, exact: true }).click();
      await expect(p.getByRole("button", { name: `Litera ${letter}`, exact: true })).toHaveCount(0);
    }
    expect(word).toBeTruthy();
    if (round === 1) expect(shown).toBe(true);
    const p = await active(phones);
    await solve(p, word!.toLowerCase());
    await expect(page.getByText(/ zgarnia \d+!$/)).toBeVisible();
    await expect(p.getByText(/dla Ciebie!$/)).toBeVisible();
    await expect(page.getByRole("img", { name: `Hasło: ${word}`, exact: true })).toBeVisible();
    await fits();
    if (round === 1) await shot("litera-2-haslo", p);
    await page.getByRole("button", { name: "Pomiń" }).click();
  }
  await toRanking(page);
  expect(errors).toEqual([]);
});

test("Litera po literze mieści najdłuższe hasło, pudła i 16 osób", async ({ page, browser }) => {
  // Hasło losuje serwer, więc podmieniamy widok ekranu na najgorszy możliwy.
  const misses = [..."BFGHJLMQRUVXĄĆĘŃÓŚŹŻ"];
  let cells = "";
  let category = "";
  let reveal = false;
  await page.routeWebSocket(/:4100/, (ws) => {
    const server = ws.connectToServer();
    server.onMessage((m) => {
      if (typeof m !== "string" || !m.startsWith('42["state"')) return ws.send(m);
      const [name, state] = JSON.parse(m.slice(2));
      if (state.view?.game === "litera") {
        const ids = state.players.map((p: { id: string }) => p.id);
        Object.assign(state.view, { cells, category, misses, outIds: ids.slice(1) });
        if (reveal) Object.assign(state.view, { phase: "reveal", winnerId: ids[0] });
        state.view.last = { playerId: ids[0], kind: "wrong", text: "bardzo długie i zupełnie nietrafione hasło z telefonu gościa" };
      }
      ws.send(`42${JSON.stringify([name, state])}`);
    });
  });
  const { shot, fits } = await table(page, browser, []);
  const code = (await page.getByTestId("code").textContent())!;
  const bots: Socket<ServerToClient, ClientToServer>[] = [];
  for (let i = 0; i < 16; i++) {
    const bot: (typeof bots)[number] = io("http://localhost:4100", { transports: ["websocket"], forceNew: true });
    expect((await botJoin(bot, code, `Długa ksywka${i}`)).ok).toBe(true);
    bots.push(bot);
  }
  await fits();
  const skip = page.getByRole("button", { name: "Pomiń" });
  const worst = PHRASES.filter((x) => x.length >= 6 && x.length <= 40).sort((a, b) => b.length - a.length);
  cells = worst[0]!.replace(/\p{L}/gu, "_");
  await page.getByRole("button", { name: "Litera po literze" }).click();
  await skip.click();
  const longWord = (x: string) => Math.max(...x.split(" ").map((w) => w.length));
  const sizes = [...worst.slice(0, 6), ...[...worst].sort((a, b) => longWord(b) - longWord(a)).slice(0, 4)];
  for (const size of [22, 30]) sizes.push(...worst.filter((x) => x.length <= size).slice(0, 3));
  for (const [i, text] of sizes.entries()) {
    cells = text.replace(/\p{L}/gu, "_");
    category = `Wariant ${i}`;
    reveal = i % 2 === 1;
    await skip.click();
    await expect(page.getByText(category, { exact: true })).toBeVisible();
    await fits();
    const picture = (await page.locator(".kineskop").boundingBox())!;
    const right = await page
      .getByRole("img", { name: /^Hasło, zakryte/ })
      .evaluate((el) => Math.max(...[...el.children].map((x) => x.getBoundingClientRect().right)));
    expect(right, text).toBeLessThan(picture.x + picture.width - 30);
    if (i === 0) await shot("litera-16");
  }
  bots.forEach((b) => b.close());
});
