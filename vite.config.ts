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
    // The browsers that know `light-dark()`, the tokens need it anyway. For older ones Vite replaces it
    // with variables that only the styles of its own build have, so an app would see no color at all.
    cssTarget: ["chrome123", "edge123", "firefox128", "safari17.5"],
    sourcemap: true,
    lib: {
      entry: {
        index: resolve(import.meta.dirname, "src/index.ts"),
        unprefixed: resolve(import.meta.dirname, "src/unprefixed.ts"),
        "locales/index": resolve(import.meta.dirname, "src/locales/index.ts"),
        "nuxt/index": resolve(import.meta.dirname, "src/nuxt/index.ts"),
        "nuxt/toast.plugin": resolve(import.meta.dirname, "src/nuxt/toast.plugin.ts"),
        "resolver/index": resolve(import.meta.dirname, "src/resolver/index.ts"),
        "charts/index": resolve(import.meta.dirname, "src/charts/index.ts"),
        "code/index": resolve(import.meta.dirname, "src/code/index.ts"),
        "editor/index": resolve(import.meta.dirname, "src/editor/index.ts"),
        "table/index": resolve(import.meta.dirname, "src/table/index.ts"),
        "forms/index": resolve(import.meta.dirname, "src/forms/index.ts"),
        "kanban/index": resolve(import.meta.dirname, "src/kanban/index.ts"),
        "maps/index": resolve(import.meta.dirname, "src/maps/index.ts"),
        "motion/index": resolve(import.meta.dirname, "src/motion/index.ts"),
        "dates-adv/index": resolve(import.meta.dirname, "src/dates-adv/index.ts")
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
