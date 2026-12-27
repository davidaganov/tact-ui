import tailwindcss from "@tailwindcss/vite"
import vue from "@vitejs/plugin-vue"
import { resolve } from "node:path"
import { defineConfig } from "vite"
import { catalogPlugin } from "./catalog.ts"

export default defineConfig({
  root: resolve(import.meta.dirname),
  plugins: [catalogPlugin(), vue(), tailwindcss()],
  optimizeDeps: {
    exclude: ["maplibre-gl"]
  },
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
    emptyOutDir: true,
    sourcemap: true
  }
})
