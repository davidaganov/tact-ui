import tailwindcss from "@tailwindcss/vite"
import vue from "@vitejs/plugin-vue"
import { resolve } from "node:path"
import { defineConfig } from "vite"

export default defineConfig({
  root: resolve(import.meta.dirname),
  plugins: [vue(), tailwindcss()],
  server: {
    port: 5176,
    strictPort: true
  },
  preview: {
    port: 5176,
    strictPort: true
  },
  build: {
    outDir: resolve(import.meta.dirname, "dist"),
    emptyOutDir: true
  }
})
