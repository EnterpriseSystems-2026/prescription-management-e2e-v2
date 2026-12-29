import { defineConfig, devices } from "@playwright/test";

const apiBaseUrl = process.env.API_BASE_URL ?? "https://localhost:7100";
const webBaseUrl = process.env.WEB_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: {
    timeout: 20_000,
  },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    ignoreHTTPSErrors: true,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "api",
      testMatch: /tests\/api\/.*\.spec\.ts/,
      use: {
        baseURL: apiBaseUrl,
      },
    },
    {
      name: "web-chromium",
      testMatch: /tests\/web\/.*\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        baseURL: webBaseUrl,
      },
    },
  ],
});
