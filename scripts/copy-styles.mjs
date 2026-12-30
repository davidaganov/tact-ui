import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { addons } from "./addons.mjs"

const rootDir = resolve(import.meta.dirname, "..")
const srcStylesDir = resolve(rootDir, "src/styles")
const distStylesDir = resolve(rootDir, "dist/styles")

mkdirSync(distStylesDir, { recursive: true })

copyFileSync(resolve(srcStylesDir, "tokens.css"), resolve(distStylesDir, "tokens.css"))
copyFileSync(resolve(srcStylesDir, "theme-base.css"), resolve(distStylesDir, "theme-base.css"))

const dist = resolve(rootDir, "dist")
// Vue Flow ships one flat stylesheet for all widgets. Split the pinned
// version's minimap selectors and defaults before indexing addon assets.
const flowRoot = resolve(rootDir, "node_modules/@xyflow/vue")
const flowCss = readFileSync(resolve(flowRoot, "dist/base.css"), "utf8")
const defaults = []
const rules = []
const canvasCss = flowCss
  .replace(/--xy-minimap-[a-z-]+-default:[^;]+;/g, (declaration) => {
    defaults.push(declaration)
    return ""
  })
  .replace(/\.vue-flow__minimap[^{]*\{[^{}]*\}/g, (rule) => {
    rules.push(rule)
    return ""
  })
if (rules.length !== 4 || defaults.length !== 7 || canvasCss.includes("minimap"))
  throw new Error("Unexpected Vue Flow stylesheet")
writeFileSync(resolve(dist, "flow/base.css"), canvasCss)
writeFileSync(
  resolve(dist, "flow/minimap/base.css"),
  [".vue-flow {", ...defaults, "}", ...rules].join("\n")
)
copyFileSync(resolve(flowRoot, "LICENSE"), resolve(dist, "flow/xyflow.LICENSE"))
const files = readdirSync(dist, { recursive: true })
  .map((path) => path.replaceAll("\\", "/"))
  .sort()
const entries = addons.toSorted((a, b) => b.dir.length - a.dir.length)
const owner = (file) => entries.find((entry) => file.startsWith(entry.dir + "/"))
const imports = (paths) => paths.map((path) => '@import "' + path + '";')
const coreCss = files.filter((file) => file.startsWith("components/") && file.endsWith(".css"))
writeFileSync(
  resolve(distStylesDir, "components.css"),
  imports(coreCss.map((file) => "../" + file)).join("\n") + "\n"
)

// Use only the directories owned by this entry, including nested component folders.
for (const entry of entries) {
  const local = files
    .filter((file) => owner(file) === entry)
    .map((file) => file.slice(entry.dir.length + 1))
  const styles = local
    .filter((file) => file.endsWith(".css") && file !== "style.css")
    .sort((a, b) => Number(b === "base.css") - Number(a === "base.css"))
    .map((file) => "./" + file)
  const includedStyles = (entry.includes ?? []).map((id) => {
    const rel = id.startsWith(entry.dir + "/") ? "./" + id.slice(entry.dir.length + 1) : "../" + id
    return rel + "/style.css"
  })
  const dirs = new Set(
    local
      .filter((file) => file.endsWith(".js"))
      .map((file) => file.slice(0, file.lastIndexOf("/") + 1))
  )
  const sources = [...dirs].map((dir) => '@source "./' + dir + '*.js";')
  writeFileSync(
    resolve(dist, entry.dir, "style.css"),
    [...imports([...entry.css, ...includedStyles, ...styles]), ...sources, ""].join("\n")
  )
}

const animationPackage = resolve(rootDir, "node_modules/tw-animate-css")
copyFileSync(
  resolve(animationPackage, "dist/tw-animate.css"),
  resolve(distStylesDir, "animations.css")
)
copyFileSync(resolve(animationPackage, "LICENSE"), resolve(distStylesDir, "animations.LICENSE"))

// Tailwind must never scan optional entries or generated declarations.
const sources = ["components", "composables", "lib", "locales", "nuxt", "resolver"].map(
  (dir) => '@source "../' + dir + '/**/*.js";'
)
const themeCss = [
  '@import "./tokens.css";',
  '@import "./theme-base.css";',
  '@import "./animations.css";',
  '@import "./components.css";',
  ...sources,
  ""
].join("\n")

writeFileSync(resolve(distStylesDir, "theme.css"), themeCss, "utf8")

// Keep utility aliases for TactUI without replacing the host application's scales and palette.
const themeBase = readFileSync(resolve(srcStylesDir, "theme-base.css"), "utf8")
const utilityTheme = themeBase.match(/@theme inline \{([\s\S]*?)\n\}/)
if (!utilityTheme) throw new Error("TactUI utility theme not found")
const aliases = utilityTheme[1].split("\n")
const ownAliases = aliases.filter((line) =>
  /^\s*--(?:color-(?:surface|fg|border-\d|danger|warning|success|info)|shadow-(?:[1-4]|card|focus)|text-(?:h[1-6]|body|label)|transition-duration-fast)/.test(
    line
  )
)
// Names that the host application may have as well. As defaults they give way to its values wherever
// it sets them, and when it has none, the components still get their colors and fonts.
const sharedAliases = aliases.filter((line) =>
  /^\s*--(?:color-(?:primary|secondary|background|border:)|font-(?:display|body))/.test(line)
)
writeFileSync(
  resolve(distStylesDir, "integration-base.css"),
  themeBase.replace(
    utilityTheme[0],
    [
      "@theme inline {",
      ...ownAliases,
      "}",
      "",
      "@theme default inline {",
      ...sharedAliases,
      "}"
    ].join("\n")
  ),
  "utf8"
)
writeFileSync(
  resolve(distStylesDir, "integration.css"),
  [
    '@import "./tokens.css" layer(base);',
    '@import "./integration-base.css";',
    '@import "./animations.css";',
    '@import "./components.css" layer(components);',
    ...sources,
    ""
  ].join("\n"),
  "utf8"
)
