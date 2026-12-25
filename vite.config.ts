import vue from "@vitejs/plugin-vue"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { defineConfig } from "vite"

const pkg = JSON.parse(readFileSync(resolve(import.meta.dirname, "package.json"), "utf8")) as {
  dependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
}

const externalPackages = [
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {})
]

// The Nuxt module runs in Node, and `#app` is the alias Nuxt resolves for the toast plugin
const isExternal = (id: string) =>
  id === "#app" ||
  id.startsWith("node:") ||
  externalPackages.some((name) => id === name || id.startsWith(`${name}/`))

export default defineConfig({
  plugins: [vue()],
  build: {
    emptyOutDir: true,
    cssCodeSplit: false,
    sourcemap: true,
    lib: {
      entry: {
        index: resolve(import.meta.dirname, "src/index.ts"),
        unprefixed: resolve(import.meta.dirname, "src/unprefixed.ts"),
        "locales/index": resolve(import.meta.dirname, "src/locales/index.ts"),
        "nuxt/index": resolve(import.meta.dirname, "src/nuxt/index.ts"),
        "nuxt/toast.plugin": resolve(import.meta.dirname, "src/nuxt/toast.plugin.ts")
      },
      formats: ["es"]
    },
    rolldownOptions: {
      external: isExternal,
      output: {
        preserveModules: true,
        preserveModulesRoot: "src",
        // The script and the styles of a component are modules of their own. They get names of their
        // own too, so that the component itself is `UiButton.vue.js` and not `UiButton2.vue.js`.
        entryFileNames: ({ facadeModuleId }) => {
          const part = facadeModuleId?.match(/\?vue&type=(\w+)/)?.[1]
          return part ? `[name].${part}.js` : "[name].js"
        },
        assetFileNames: (assetInfo) => {
          if (assetInfo.names?.some((name) => name.endsWith(".css"))) {
            return "styles/components.css"
          }
          return "assets/[name][extname]"
        }
      }
    }
  }
})
