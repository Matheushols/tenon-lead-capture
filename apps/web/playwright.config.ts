import { defineConfig, devices } from "@playwright/test";
import { apiUrl, webUrl } from "./e2e/settings.ts";

/** Runs the production build on ports and a database of its own, beside the development ones. */
export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  workers: 2,
  reporter: "list",
  use: { baseURL: webUrl, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: devices["Desktop Chrome"] },
    { name: "phone", use: devices["Pixel 7"] },
  ],
  webServer: [
    { command: "node e2e/start-api.ts", url: `${apiUrl}/api/health` },
    {
      command: "npm run build && npm start",
      url: webUrl,
      env: { API_URL: apiUrl, PORT: new URL(webUrl).port },
      timeout: 120_000,
    },
  ],
});
