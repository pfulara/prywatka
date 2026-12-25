// Sprawdza, czy odnośniki do rysunków w src/bajki.json nadal prowadzą do obrazków.
// Wczytuje je w Chrome, tak jak gra, bo Fandom odrzuca zwykłe skrypty, a Wikipedia zbyt szybkie zapytania.
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const all = JSON.parse(readFileSync(new URL("../src/bajki.json", import.meta.url), "utf8"));
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
const page = await browser.newPage();
await page.route("http://localhost/", (r) => r.fulfill({ contentType: "text/html", body: "<body></body>" }));
await page.goto("http://localhost/");
let bad = 0;
for (const { id, name, url } of all) {
  const ok = await page.evaluate(
    (src) =>
      new Promise((done) => {
        const img = new Image();
        img.onload = () => done(true);
        img.onerror = () => done(false);
        setTimeout(() => done(false), 8_000);
        img.src = src;
      }),
    url,
  );
  if (!ok) {
    bad++;
    console.log(`NIE DZIAŁA | ${id} | ${name} | ${url}`);
  }
  await page.waitForTimeout(250);
}
await browser.close();
console.log(`Działa ${all.length - bad} z ${all.length}`);
if (bad) process.exitCode = 1;
