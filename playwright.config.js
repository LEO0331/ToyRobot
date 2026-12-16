import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./test/e2e",
  retries: 0,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:8080",
    headless: true,
    viewport: { width: 1280, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run web:start",
    url: "http://127.0.0.1:8080/",
    reuseExistingServer: false,
    timeout: 120000,
  },
});
