import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs"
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

const themeCss = [
  '@import "./tokens.css";',
  '@import "./theme-base.css";',
  '@import "tw-animate-css";',
  '@import "simplebar-vue/dist/simplebar.min.css";',
  '@import "./components.css";',
  '@source "..";',
  ""
].join("\n")

writeFileSync(resolve(distStylesDir, "theme.css"), themeCss, "utf8")
