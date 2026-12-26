import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

const rootDir = resolve(import.meta.dirname, "..")
const srcStylesDir = resolve(rootDir, "src/styles")
const distStylesDir = resolve(rootDir, "dist/styles")

mkdirSync(distStylesDir, { recursive: true })

copyFileSync(resolve(srcStylesDir, "tokens.css"), resolve(distStylesDir, "tokens.css"))
copyFileSync(resolve(srcStylesDir, "theme-base.css"), resolve(distStylesDir, "theme-base.css"))

const componentsCssPath = resolve(distStylesDir, "components.css")
if (!existsSync(componentsCssPath)) {
  writeFileSync(componentsCssPath, "", "utf8")
}

const animationPackage = resolve(rootDir, "node_modules/tw-animate-css")
copyFileSync(
  resolve(animationPackage, "dist/tw-animate.css"),
  resolve(distStylesDir, "animations.css")
)
copyFileSync(resolve(animationPackage, "LICENSE"), resolve(distStylesDir, "animations.LICENSE"))

const themeCss = [
  '@import "./tokens.css";',
  '@import "./theme-base.css";',
  '@import "./animations.css";',
  '@import "./components.css";',
  '@source "..";',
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
    '@source "..";',
    ""
  ].join("\n"),
  "utf8"
)
