import { createGameServer } from "./server";

const production = process.env.NODE_ENV === "production" || !!process.env.RAILWAY_ENVIRONMENT_NAME;
const origins = (process.env.WEB_ORIGIN ?? "")
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);
if (production && origins.length === 0) {
  console.error("Brakuje WEB_ORIGIN, np. https://prywatka.vercel.app");
  process.exit(1);
}

const port = Number(process.env.PORT ?? 4100);
const server = createGameServer({
  origin: origins.length ? origins : true,
  trustProxy: production,
});
server.http.listen(port, () => console.log(`Serwer gry działa na porcie ${port}`));

for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.on(signal, () => void server.close().then(() => process.exit(0)));
