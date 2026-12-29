import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: "./e2e",
  testIgnore: ["**/fullMatrix.spec.ts"],
  timeout: 30_000,
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4179",
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 900 },
    // CI uploads the traces, see `.github/workflows/ci.yml`
    trace: process.env.CI ? "retain-on-failure" : "off"
  },
  webServer: {
    command:
      "pnpm exec vite --config playground/vite.config.ts --host 127.0.0.1 --port 4179 --strictPort --bypass-lock",
    url: "http://127.0.0.1:4179",
    reuseExistingServer: true,
    timeout: 60_000
  }
})
