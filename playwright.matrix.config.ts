import { defineConfig } from "@playwright/test"
import baseConfig from "./playwright.config"

export default defineConfig({
  ...baseConfig,
  testMatch: "**/fullMatrix.spec.ts",
  testIgnore: [],
  fullyParallel: true
})
