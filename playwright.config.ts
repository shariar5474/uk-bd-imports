import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3099",
    headless: true,
    launchOptions: {
      executablePath:
        process.env.PLAYWRIGHT_CHROME_PATH ||
        "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    },
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: "npm run start -- -p 3099",
    url: "http://127.0.0.1:3099/api/health",
    reuseExistingServer: true,
    timeout: 60000,
  },
});
