import { resolve } from "node:path"
import { brotliCompressSync } from "node:zlib"
import { build } from "vite"

// Bundle the public entry with dependencies, as a consumer's client build would.
const scenarios = [
  { name: "Button", imports: ["TactButton"], budget: 52_000 },
  {
    name: "Forms",
    imports: ["TactProvider", "TactButton", "TactInput", "TactSelect", "TactDatePicker"],
    budget: 120_000
  },
  {
    name: "Data and overlays",
    imports: ["TactProvider", "TactDataTable", "TactDialog", "TactDropdown"],
    budget: 85_000
  }
]
const entry = resolve("dist/index.js").replaceAll("\\", "/")
const id = "virtual:tact-ui-size"
for (const { name, imports, budget } of scenarios) {
  const { output } = await build({
    configFile: false,
    logLevel: "silent",
    plugins: [
      {
        name: "tact-ui-consumer-size",
        resolveId(source) {
          if (source === id) return "\0" + id
        },
        load(source) {
          if (source !== "\0" + id) return
          return `import { ${imports.join(", ")} } from ${JSON.stringify(entry)}
globalThis.consumerComponents = [${imports.join(", ")}]`
        }
      }
    ],
    build: {
      write: false,
      minify: true,
      rollupOptions: { input: id }
    }
  })
  const bytes = output.reduce(
    (sum, item) =>
      sum + brotliCompressSync(item.type === "chunk" ? item.code : item.source).byteLength,
    0
  )
  console.log(`${name}: ${(bytes / 1000).toFixed(2)} kB Brotli / ${budget / 1000} kB`)
  if (bytes > budget) process.exitCode = 1
}
