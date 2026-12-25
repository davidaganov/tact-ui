import { readFileSync } from "node:fs"
import { relative, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import * as kit from "../dist/index.js"
import tactUiModule from "../dist/nuxt/index.js"

// The Nuxt module imports the components from their own files in `dist`. Nothing else uses these
// paths, so a renamed file would go unnoticed until an app is built.
const distDir = resolve(import.meta.dirname, "../dist")
const entry = readFileSync(resolve(distDir, "index.js"), "utf8")
const components = []
tactUiModule(undefined, {
  options: { build: { transpile: [] }, plugins: [] },
  hook: (name, callback) => {
    if (name === "components:extend") callback(components)
  }
})

const problems = []
for (const { pascalName, filePath, export: exportName } of components) {
  const path = relative(distDir, filePath).replaceAll("\\", "/")
  // The entry has to use the same file: next to it are the script and the styles of the component
  if (!entry.includes(`"./${path}"`)) {
    problems.push(`${pascalName}: dist/index.js does not import ${path}`)
    continue
  }
  const file = await import(pathToFileURL(filePath).href)
  if (!kit[pascalName] || file[exportName] !== kit[pascalName]) {
    problems.push(`${pascalName}: ${path} exports something else`)
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"))
  process.exit(1)
}
console.log(`Nuxt module: ${components.length} components found in their own files`)
