import tailwind from "@tailwindcss/vite"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { brotliCompressSync, constants } from "node:zlib"
import { build } from "vite"
import { addons } from "./addons.mjs"

const digest = (data) => createHash("sha256").update(data).digest("hex")
const byDepth = [...addons].sort((left, right) => right.dir.length - left.dir.length)
export const checkGraph = (ids, selected) => {
  const expanded = new Set(selected)
  for (const entry of selected) {
    for (const includedId of entry.includes ?? []) {
      const target = addons.find((a) => a.id === includedId)
      if (target) expanded.add(target)
    }
  }
  const allowed = new Set([...expanded].flatMap((entry) => entry.peers))
  // Mermaid ships its own lazy math renderer. The Markdown math entry stays isolated.
  if (allowed.has("mermaid")) allowed.add("katex")
  const excluded = addons.flatMap((entry) => entry.peers).filter((peer) => !allowed.has(peer))
  for (const id of ids) {
    const path = id.replaceAll("\\", "/")
    const owner = byDepth.find((entry) => path.includes("/tact-ui/dist/" + entry.dir + "/"))
    if (owner) assert(expanded.has(owner), "Leaked " + owner.id + " in " + id)
    for (const peer of excluded) {
      assert(
        !path.includes("/node_modules/" + peer + "/") &&
          path !== peer &&
          !path.startsWith(peer + "/"),
        "Leaked " + peer + " in " + id
      )
    }
  }
}

export const consumer = async (dir, report, name, selected, theme = "theme", extra = "") => {
  console.log("Vite", name)
  mkdirSync(report, { recursive: true })
  const css = [
    '@import "tailwindcss" source(none);',
    '@import "tact-ui/' + theme + '.css";',
    ...selected.map((a) => '@import "' + a.style + '";')
  ].join("\n")
  writeFileSync(join(dir, "style.css"), css)
  writeFileSync(
    join(dir, "index.html"),
    '<div id="app"></div><script type="module" src="/main.ts"></script>'
  )
  const imports = selected
    .map(
      (a, i) =>
        "import * as addon" + i + ' from "' + a.pkg + '"\nglobalThis.addon' + i + "=addon" + i
    )
    .join("\n")
  writeFileSync(
    join(dir, "main.ts"),
    `import "./style.css"
 import { createSSRApp,h } from "vue"
 import { TactButton,TactProvider } from "tact-ui"
 ${imports}
 ${extra}
 export const app=createSSRApp({render:()=>h(TactProvider,null,{default:()=>h(TactButton,{onClick:()=>document.title="clicked"},()=> "Action")})})
 if(!import.meta.env.SSR)app.mount("#app")`
  )
  const result = {}
  for (const ssr of [false, true]) {
    const key = ssr ? "server" : "client"
    const { output } = await build({
      root: dir,
      configFile: false,
      logLevel: "error",
      plugins: [tailwind()],
      ssr: { noExternal: ["tact-ui"] },
      build: {
        minify: true,
        ssr: ssr ? "main.ts" : false,
        outDir: key,
        manifest: true,
        ssrManifest: ssr,
        emptyOutDir: true,
        rollupOptions: ssr
          ? undefined
          : {
              output: {
                entryFileNames: "assets/[name].js",
                chunkFileNames: "assets/[name].js",
                assetFileNames: "assets/[name][extname]"
              }
            }
      }
    })
    if (
      !ssr &&
      selected.some((a) => a.id === "diagrams") &&
      !selected.some((a) => a.id === "markdown/math")
    ) {
      const chunks = output.filter((item) => item.type === "chunk")
      const math = chunks.filter((chunk) =>
        chunk.moduleIds.some((id) => id.replaceAll("\\", "/").includes("/node_modules/katex/"))
      )
      for (const chunk of math) {
        assert(
          !chunk.isEntry &&
            !chunks.some(
              (other) => !math.includes(other) && other.imports.includes(chunk.fileName)
            ),
          "Mermaid math must remain lazy"
        )
      }
    }
    const files = output.map((item) => {
      const chunk = item.type === "chunk"
      const data = chunk ? item.code : item.source
      const ids = chunk ? [...item.moduleIds, ...item.imports, ...item.dynamicImports] : []
      checkGraph(ids, selected)
      if (!ssr && chunk && !selected.some((entry) => entry.id === "flow/minimap")) {
        assert(
          !data.includes("vue-flow__minimap-svg"),
          "Unexpected minimap implementation in " + name
        )
      }
      for (const id of ids)
        assert(!id.includes("__vite-optional-peer-dep"), "Missing optional dependency " + id)
      if (item.fileName.startsWith(".vite/"))
        writeFileSync(join(report, name + "-" + key + "-" + item.fileName.slice(6)), data)
      if (item.fileName.endsWith(".css"))
        writeFileSync(join(report, name + "-" + key + ".css"), data)
      return {
        file: item.fileName,
        bytes: Buffer.byteLength(data),
        brotli: brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } })
          .length,
        hash: digest(data),
        ids
      }
    })
    writeFileSync(join(report, name + "-" + key + ".json"), JSON.stringify(files, null, 2))
    result[key] = files
      .filter((f) => !f.file.startsWith(".vite/"))
      .map(({ file, hash }) => file + " " + hash)
      .sort()
  }
  return result
}
