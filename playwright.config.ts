import { defineConfig } from "@playwright/test";
import chromium from "@sparticuz/chromium";
export default defineConfig({
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 5173",
    url: "http://127.0.0.1:5173/kurts-wrapped/",
    reuseExistingServer: true,
  },
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  timeout: 600000,
  use: {
    baseURL: "http://127.0.0.1:5173/kurts-wrapped/",
    launchOptions: {
      executablePath: await chromium.executablePath(),
      args: chromium.args,
    },
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 1000 } } },
    {
      name: "mobile",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
});
