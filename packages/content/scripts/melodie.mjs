// Buduje src/melodie.json z listy melodie.txt („Wykonawca – Tytuł” pod „# Kategoria”).
// Gdy wyszukiwarka trafia w złą wersję, dopisz numer utworu: „Wykonawca – Tytuł | 123456”.
// Dźwięk zostaje u Apple: zapisujemy tylko odnośniki do 30-sekundowych fragmentów.
// Znane utwory odświeża jednym zapytaniem, więc gdy odnośniki wygasną, wystarczy uruchomić ponownie.
// Wyszukiwarka przyjmuje ok. 20 zapytań na minutę, stąd przerwy przy nowych utworach.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const list = new URL("./melodie.txt", import.meta.url);
const out = new URL("../src/melodie.json", import.meta.url);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) =>
  s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const core = (s) => norm(s.replace(/[([].*?[)\]]/g, " ")) || norm(s);
const slug = (s) => norm(s).replace(/ /g, "-");

async function api(path, params) {
  for (let i = 0; i < 6; i++) {
    const res = await fetch(`https://itunes.apple.com/${path}?${new URLSearchParams(params)}`).catch(() => null);
    if (res?.ok) return (await res.json()).results;
    await wait(20_000);
  }
  throw new Error("Apple nie odpowiada, spróbuj później");
}

const BAD = /karaoke|tribute|made famous|cover|originally|instrumental|live|na żywo|koncert|remix|\bmix\b|nightcore|sped up|slowed|acoustic|akustycz|demo|re-?record|lullaby|8-bit|ringtone/i;
function best(results, artist, title) {
  const names = artist.split(" & ").map(norm);
  const t = core(title);
  return results
    .filter((r) => r.previewUrl && names.some((n) => ` ${norm(r.artistName)} `.includes(` ${n} `)))
    .filter((r) => core(r.trackName) === t || norm(r.trackName) === norm(title) || ` ${norm(r.trackName)} `.startsWith(` ${t} `))
    .map((r, i) => ({
      r,
      cost: i + (BAD.test(r.trackName.replace(title, "")) ? 100 : 0) + (BAD.test(r.collectionName ?? "") ? 50 : 0) + (core(r.trackName) === t ? 0 : 30),
    }))
    .sort((a, b) => a.cost - b.cost)[0];
}

const old = new Map((existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : []).map((s) => [s.id, s]));
const songs = [];
let category = "";
for (const line of readFileSync(list, "utf8").split("\n").filter(Boolean)) {
  if (line.startsWith("# ")) category = line.slice(2);
  else {
    const [name, pinned] = line.split(" | ");
    const [artist, title] = name.split(" – ");
    const id = slug(`${artist} ${title}`);
    songs.push({ id, category, artist, title, track: Number(pinned) || old.get(id)?.track, url: old.get(id)?.url });
  }
}

const known = songs.filter((s) => s.track);
for (let i = 0; i < known.length; i += 150) {
  const part = known.slice(i, i + 150);
  const found = new Map((await api("lookup", { id: part.map((s) => s.track).join(","), country: "PL" })).map((r) => [r.trackId, r]));
  for (const s of part) {
    const url = found.get(s.track)?.previewUrl;
    if (url) s.url = url;
    else s.track = s.url = undefined;
  }
}

const save = () => writeFileSync(out, `[\n${songs.filter((s) => s.url).map((s) => `  ${JSON.stringify(s)}`).join(",\n")}\n]\n`);
for (const s of songs.filter((x) => !x.track)) {
  const hit = best(await api("search", { term: `${s.artist.replace(" & ", " ")} ${s.title}`, country: "PL", entity: "song", limit: "25" }), s.artist, s.title);
  if (hit) {
    s.track = hit.r.trackId;
    s.url = hit.r.previewUrl;
    console.log(`${hit.cost >= 30 ? "SPRAWDŹ" : "ok"} | ${s.artist} – ${s.title} | ${hit.r.artistName} – ${hit.r.trackName} | ${hit.r.collectionName}`);
  } else console.log(`BRAK | ${s.artist} – ${s.title}`);
  save();
  await wait(3_100);
}
save();
console.log(`Gotowe: ${songs.filter((s) => s.url).length} z ${songs.length}`);
