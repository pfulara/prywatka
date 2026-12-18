import { readFileSync } from "node:fs";
import type { ClientToServer, PlayerState, ServerToClient } from "@imprezownia/shared";
import { expect, test, type Page } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import { botJoin, table, toLobby, toRanking } from "./stol";

const emotkiPuzzles: { emoji: string; answer: string }[] = JSON.parse(
  readFileSync("packages/content/src/emotki.json", "utf8"),
);

const tap = (p: Page, name: string | RegExp) => p.getByRole("button", { name, exact: typeof name === "string" }).dispatchEvent("pointerdown");

test("Jednym głosem: te same odpowiedzi, łączenie i ranking", async ({ page, browser }) => {
  const { phones, errors, shot, fits } = await table(page, browser, ["Ola", "Kuba", "Grzegorz"]);
  const skip = page.getByRole("button", { name: "Pomiń" });
  await fits();
  await shot("nowe-0-poczekalnia", phones[0]);
  await phones[0]!.getByRole("button", { name: "Zagrajmy: Jednym głosem" }).click();
  await skip.click();
  for (let round = 1; round <= 8; round++) {
    await expect(page.getByText(`Hasło ${round} z 8`)).toBeVisible();
    await fits();
    for (const [i, p] of phones.entries()) {
      await p.getByLabel("Co wpisze reszta?").fill(["Auto", "samochód", "auto"][i]!);
      if (i === 0 && round === 1) await shot("glos-1-haslo", p);
      await p.getByRole("button", { name: "Odpowiadam" }).click();
    }
    await expect(page.getByText("+100")).toBeVisible();
    await fits();
    if (round === 1) {
      await shot("glos-2-odpowiedzi", phones[0]);
      await expect(phones[1]!.getByRole("button", { name: "samochód" })).toHaveCount(0);
      await phones[0]!.getByRole("button", { name: "samochód" }).click();
      await phones[0]!.getByRole("button", { name: "Auto" }).click();
      await expect(page.getByText("+200")).toBeVisible();
      await expect(phones[1]!.getByText("+200 punktów")).toBeVisible();
    }
    await skip.click();
  }
  await toRanking(page);
  await fits();
  await shot("nowe-9-ranking");
  expect(errors).toEqual([]);
});

test("Emotki: pudło, podpowiedź, trafienie i ranking", async ({ page, browser }) => {
  const { phones, errors, shot, fits } = await table(page, browser, ["Ola", "Kuba"]);
  const skip = page.getByRole("button", { name: "Pomiń" });
  await phones[0]!.getByRole("button", { name: "Zagrajmy: Emotki" }).click();
  await skip.click();
  for (let round = 1; round <= 10; round++) {
    await expect(page.getByText(`Zagadka ${round} z 10`)).toBeVisible();
    await fits();
    const seen = (await page.locator(".kineskop p").first().textContent())!;
    const { answer } = emotkiPuzzles.find((x) => x.emoji === seen)!;
    const say = async (p: Page, text: string) => {
      await p.getByLabel(/Co to jest/).fill(text);
      await p.getByRole("button", { name: "Sprawdzam" }).click();
    };
    if (round === 1) {
      await say(phones[0]!, "bzdura");
      await expect(phones[0]!.getByText("„bzdura” to nie to")).toBeVisible();
      await expect(phones[0]!.getByLabel(/Co to jest/)).toHaveValue("");
      await shot("emotki-1-zagadka", phones[0]);
    }
    await say(phones[1]!, answer);
    await expect(phones[1]!.getByText("Trafione!")).toBeVisible();
    await expect(page.getByText(answer, { exact: true })).toHaveCount(0);
    await skip.click();
    await expect(page.getByLabel(/^Podpowiedź:/)).toBeVisible();
    await fits();
    if (round === 1) await shot("emotki-2-podpowiedz", phones[0]);
    if (round % 2) await say(phones[0]!, answer);
    else await skip.click();
    await expect(page.getByRole("heading", { name: answer, exact: true })).toBeVisible();
    await fits();
    if (round === 1) await shot("emotki-3-odpowiedz", phones[0]);
    await skip.click();
  }
  await toRanking(page);
  expect(errors).toEqual([]);
});

/** Przechodzi bieżącą konkurencję na jednym telefonie i zwraca jej nazwę. */
async function compete(p: Page, event: string) {
  if (event === "Zielone!") {
    await expect(p.getByRole("button", { name: "Teraz!" })).toBeVisible({ timeout: 8000 });
    await p.waitForTimeout(150);
    await tap(p, "Teraz!");
  } else if (event === "Równo pięć") {
    await tap(p, /^Start/);
    await p.waitForTimeout(4900);
    await tap(p, /^Stop/);
  } else if (event === "Młócka") {
    await tap(p, "Klikaj!");
    for (let i = 0; i < 20; i++) await p.getByRole("button", { name: /^\d+$/ }).dispatchEvent("pointerdown");
  } else if (event === "Po kolei") {
    await tap(p, "3");
    await expect(p.getByText("kara 0,5 s")).toBeVisible();
    for (let n = 1; n <= 9; n++) await tap(p, String(n));
  } else if (event === "Kolor czy słowo") {
    for (let i = 0; i < 4; i++) await tap(p, "czerwony");
  } else if (event === "Strzałki") {
    for (let i = 0; i < 4; i++) await tap(p, "w górę");
  } else if (event === "Szybka matma") {
    for (let i = 0; i < 3; i++) await p.getByRole("button", { name: /^\d+$/ }).first().dispatchEvent("pointerdown");
  } else if (event === "Łap gwiazdki") {
    // Gwiazdki same się zmieniają; łapiemy, co się da, aż gra się skończy.
    const star = p.getByRole("button", { name: "Gwiazdka" });
    for (let i = 0; i < 6; i++) {
      await expect(star).toBeVisible({ timeout: 3000 });
      await star.dispatchEvent("pointerdown");
      await p.waitForTimeout(700);
    }
  } else {
    for (let i = 1; i <= 5; i++) {
      await expect(p.getByText(`Plansza ${i} z 5`)).toBeVisible();
      // Gra odrzuca wyniki szybsze, niż potrafi człowiek.
      await p.waitForTimeout(200);
      const names = await p.getByRole("button", { name: /^Postać/ }).evaluateAll((all) => all.map((b) => b.ariaLabel!));
      const who = names.map((n) => n.split(": ")[1]!);
      await tap(p, names[who.findIndex((w) => who.filter((x) => x === w).length === 1)]!);
    }
  }
}

test("Refleks: sześć konkurencji do rankingu", async ({ page, browser }) => {
  const { phones, errors, shot, fits } = await table(page, browser, ["Ola", "Kuba"]);
  const skip = page.getByRole("button", { name: "Pomiń" });
  await phones[0]!.getByRole("button", { name: "Zagrajmy: Refleks" }).click();
  await skip.click();
  for (let round = 1; round <= 6; round++) {
    await expect(page.getByText(`Konkurencja ${round} z 6`)).toBeVisible();
    await fits();
    const event = (await page.locator(".kineskop h2").textContent())!;
    if (round === 1) await shot("refleks-1-zasady", phones[0]);
    await skip.click();
    await expect(page.getByText("Teraz! Patrzcie na telefony.")).toBeVisible();
    if (process.env.SHOTS) await phones[0]!.screenshot({ path: `${process.env.SHOTS}/refleks-${event.replace(/\W/g, "")}-telefon.png` });
    await Promise.all(phones.map((p) => compete(p, event)));
    await expect(page.getByText("+1000").first(), event).toBeVisible({ timeout: 20_000 });
    await fits();
    if (round === 1) await shot("refleks-2-wyniki", phones[0]);
    await skip.click();
  }
  await toRanking(page);
  expect(errors).toEqual([]);
});

test("Nowe gry mieszczą 16 osób", async ({ page, browser }) => {
  const { shot, fits } = await table(page, browser, []);
  const code = (await page.getByTestId("code").textContent())!;
  const bots: Socket<ServerToClient, ClientToServer>[] = [];
  for (let i = 0; i < 16; i++) {
    const bot: (typeof bots)[number] = io("http://localhost:4100", { transports: ["websocket"], forceNew: true });
    const sent = new Set<string>();
    bot.on("state", (s) => {
      const { view } = s as PlayerState;
      const once = (key: string, action: unknown) => {
        if (sent.has(key)) return;
        sent.add(key);
        bot.emit("action", action, () => {});
      };
      if (view?.game === "jednymglosem" && view.phase === "question") {
        const { round } = view;
        // Na zmianę: wszyscy inaczej, wszyscy tak samo, dwie duże grupy.
        const text = round % 3 === 0 ? `${"abcdefghijklmnop"[i]!.repeat(5)} bardzo długa odpowiedź na pytanie` : round % 3 === 1 ? "to samo" : `grupa ${i % 2 ? "nieparzysta" : "parzysta"}`;
        once(`g${round}`, { type: "answer", round, text });
      }
      if (view?.game === "refleks" && view.phase === "play") {
        const value = { zielone: 200, piec: 5000, mlocka: 90, pokolei: 6000, kolor: 5, intruz: 9000, strzalki: 8, rachunek: 6, gwiazdki: 0 }[view.event] + i;
        once(`r${view.round}`, { round: view.round, value });
      }
      if (view?.game === "emotki" && view.phase === "question")
        once(`e${view.round}`, { round: view.round, text: emotkiPuzzles.find((x) => x.emoji === view.emoji)!.answer });
    });
    expect((await botJoin(bot, code, `Długa ksywka${i}`)).ok).toBe(true);
    bots.push(bot);
  }
  const skip = page.getByRole("button", { name: "Pomiń" });
  const panel = (name: RegExp) => page.getByRole("button", { name }).click();
  await panel(/Jednym głosem/);
  await skip.click();
  for (let round = 1; round <= 8; round++) {
    await expect(page.getByText(`Hasło ${round} z 8`)).toBeVisible();
    await expect(page.locator(".kineskop li").first()).toBeVisible();
    await fits();
    if (round <= 3) await shot(`glos-16-${round}`);
    await skip.click();
  }
  await toRanking(page);
  await fits();
  await toLobby(page);
  await panel(/Emotki/);
  await skip.click();
  for (let round = 1; round <= 10; round++) {
    await expect(page.getByText(`Zagadka ${round} z 10`)).toBeVisible();
    await expect(page.getByText(/^\+\d+$/).first()).toBeVisible();
    await fits();
    if (round === 1) await shot("emotki-16");
    await skip.click();
  }
  await expect(page.getByRole("heading", { name: "Wyniki: Emotki" })).toBeVisible();
  await fits();
  await shot("wyniki-16");
  await toRanking(page);
  await toLobby(page);
  await panel(/Refleks/);
  await skip.click();
  for (let round = 1; round <= 6; round++) {
    await expect(page.getByText(`Konkurencja ${round} z 6`)).toBeVisible();
    await skip.click();
    await expect(page.getByText("+1000")).toBeVisible();
    await fits();
    if (round === 1) await shot("refleks-16");
    await skip.click();
  }
  await toRanking(page);
  bots.forEach((b) => b.close());
});
