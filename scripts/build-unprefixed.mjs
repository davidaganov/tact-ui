import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

const rootDir = resolve(import.meta.dirname, "..")
const srcIndex = readFileSync(resolve(rootDir, "src/index.ts"), "utf8")
const eol = srcIndex.includes("\r\n") ? "\r\n" : "\n"

const generated = srcIndex.replace(
  /export \{ default as Tact(\w+) \} from/g,
  "export { default as $1 } from"
)

const header = `// Auto-generated from src/index.ts by scripts/build-unprefixed.mjs. Do not edit manually.${eol}`
writeFileSync(resolve(rootDir, "src/unprefixed.ts"), header + generated, "utf8")

const count = (generated.match(/export \{ default as \w+ \} from/g) ?? []).length
console.log(`Generated src/unprefixed.ts (${count} unprefixed component exports)`)
