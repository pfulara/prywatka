import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  // Wyciszone, żeby Wodzirej i Melodia nie grały w tle podczas testów.
  use: { baseURL: "http://localhost:3100", channel: "chrome", launchOptions: { args: ["--mute-audio"] } },
  webServer: [
    {
      command: "pnpm build:server && PORT=4100 pnpm start:server",
      url: "http://localhost:4100/health",
      reuseExistingServer: true,
    },
    {
      command: "pnpm build:web && pnpm --filter @imprezownia/web start",
      url: "http://localhost:3100",
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
