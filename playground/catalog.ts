import { resolve } from "node:path"
import type { Plugin } from "vite"
import { buildPlaygroundCatalog } from "../scripts/component-catalog.mjs"

const root = resolve(import.meta.dirname, "../src")
const id = "virtual:pure-catalog"
export const catalogPlugin = (): Plugin => ({
  name: "pure-catalog",
  resolveId(name) {
    if (name === id) return "\0" + id
  },
  load(name) {
    if (name === "\0" + id) return "export default " + JSON.stringify(buildPlaygroundCatalog())
  },
  handleHotUpdate(ctx) {
    if (!ctx.file.replaceAll("\\", "/").startsWith(root.replaceAll("\\", "/") + "/")) return
    const mod = ctx.server.moduleGraph.getModuleById("\0" + id)
    if (mod) return [...ctx.modules, mod]
  }
})
