import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  expect: { timeout: 10_000 }, // parallel workers share one server; absorb CPU contention
  retries: 0,
  use: { baseURL: "http://localhost:3101" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 5"] } },
  ],
  webServer: [
    { command: "node tests/e2e/mock-mempool.mjs", port: 3199, reuseExistingServer: true },
    // Requires `npm run build` first. The app talks to the mock provider, never the live network.
    { command: "npx next start -p 3101", port: 3101, env: { MEMPOOL_API_BASE: "http://localhost:3199", RATE_LIMIT_PER_MINUTE: "100000", FALLBACK_API_BASE: "" }, reuseExistingServer: false },
  ],
});
