import { readdirSync, readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { compile } from "tailwindcss"

// An app with its own Tailwind theme imports `integration.css` instead of `theme.css`. When a name is
// missing there, nothing fails: Tailwind leaves out the classes that need it and the components lose
// these styles.
const rootDir = resolve(import.meta.dirname, "..")
const distDir = resolve(rootDir, "dist")
const APP_COLOR = "#123456"

const candidates = new Set(
  readdirSync(distDir, { recursive: true })
    .filter((file) => file.endsWith(".js"))
    .flatMap((file) => readFileSync(resolve(distDir, file), "utf8").match(/[^\s"'`]+/g) ?? [])
)

const loadStylesheet = async (id, base) => {
  if (id === "app") return { path: id, base, content: `@theme { --color-primary: ${APP_COLOR}; }` }
  const path =
    id === "tailwindcss"
      ? resolve(rootDir, "node_modules/tailwindcss/index.css")
      : resolve(base, id)
  return { path, base: dirname(path), content: readFileSync(path, "utf8") }
}

const buildClasses = async (...imports) => {
  const source = ["tailwindcss", ...imports].map((id) => `@import "${id}";`).join("\n")
  const { build } = await compile(source, { base: resolve(distDir, "styles"), loadStylesheet })
  const rules = build([...candidates]).matchAll(/^\s*\.((?:\\.|[^\s{:>~+,.[])+)[^{]*\{([^}]*)/gm)
  return new Map(Array.from(rules, ([, name, body]) => [name.replaceAll("\\", ""), body]))
}

const [theme, integration, appFirst, appLast] = await Promise.all([
  buildClasses("./theme.css"),
  buildClasses("./integration.css"),
  buildClasses("app", "./integration.css"),
  buildClasses("./integration.css", "app")
])

const problems = Array.from(theme.keys())
  .filter((name) => !integration.has(name))
  .map((name) => `integration.css: the class ${name} has no styles`)
for (const classes of [appFirst, appLast]) {
  const color = classes.get("bg-primary")?.trim()
  if (!color?.includes("--color-primary") && !color?.includes(APP_COLOR)) {
    problems.push(`integration.css replaces the primary color of the app: ${color}`)
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"))
  process.exit(1)
}
console.log(`Integration styles: ${integration.size} classes, none is missing`)
