import vue from "@vitejs/plugin-vue"
import { resolve } from "node:path"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { "#app": resolve(import.meta.dirname, "__tests__/stubs/nuxtApp.ts") }
  },
  test: {
    globals: true,
    environment: "happy-dom",
    pool: "threads",
    css: false,
    include: ["__tests__/**/*.spec.ts"]
  }
})
