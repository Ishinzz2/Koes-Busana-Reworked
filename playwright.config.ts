import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
export const CRON_UJI = "rahasia-cron-tes";


export default defineConfig({
  testDir: "e2e",
  // Semua tes berbagi satu data, jadi dijalankan berurutan.
  workers: 1,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    // Bawaan: Chromium dari `npx playwright install chromium`. Isi "chrome" atau
    // "msedge" untuk memakai browser yang sudah terpasang.
    channel: process.env.KOES_BROWSER_UJI || undefined,
    baseURL: `http://localhost:${PORT}`,
    locale: "id-ID",
    timezoneId: "Asia/Jakarta",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node scripts/server-uji.mjs",
    url: `http://localhost:${PORT}`,
    // Jangan pernah memakai server lain yang kebetulan berjalan: bisa jadi memakai data asli.
    reuseExistingServer: false,
    timeout: 10 * 60_000,
    stdout: "ignore",
    env: { KOES_PORT_UJI: String(PORT), KOES_CRON_UJI: CRON_UJI },
  },
});
