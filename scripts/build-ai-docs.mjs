import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { buildCatalog } from "./component-catalog.mjs"

const rootDir = resolve(import.meta.dirname, "..")

const GROUP_LABELS = {
  app: "Provider & Setup",
  ui: "Core Primitives",
  base: "Composite Patterns",
  blocks: "Blocks",
  layouts: "Layouts",
  skeleton: "Loading & Skeletons"
}

const all = buildCatalog({ includeAddons: true })
const addons = Map.groupBy(
  all.filter((entry) => entry.pkg),
  (entry) => entry.pkg
)
const core = all.filter((entry) => !entry.pkg)
const catalog = [...core, ...[...addons.values()].flat()]
const grouped = Map.groupBy(core, (entry) => entry.group)

/** The optional packages that the files of an addon import */
const { peerDependenciesMeta } = JSON.parse(readFileSync(resolve(rootDir, "package.json"), "utf8"))
const readRequirements = (group) => {
  const dir = resolve(rootDir, "src", group)
  const code = readdirSync(dir)
    .map((file) => readFileSync(resolve(dir, file), "utf8"))
    .join("\n")
  return Object.keys(peerDependenciesMeta).filter((name) =>
    new RegExp(`from "${name}["/]`).test(code)
  )
}

const describe = (item) => {
  const propNames = item.props
    .filter((p) => !["ui", "class", "id", "testId"].includes(p.name))
    .slice(0, 6)
    .map((p) => p.name)
  const partsHint = item.parts.length ? `; ui parts: ${item.parts.join(", ")}` : ""
  const summary = propNames.length
    ? `Props: ${propNames.join(", ")}${partsHint}.`
    : "Primitive component."
  return `- [${item.name}](./${item.source}): ${summary}`
}

const llmsLines = [
  "# TactUI",
  "",
  "> Themeable Vue 3 + Reka UI + Tailwind CSS v4 component library and framework-agnostic design system (OKLCH palettes, WCAG 2.2 + APCA contrast, concentric radii, unified 4px control sizing, overlay scrollbars, pointer-aware focus).",
  "",
  "## Documentation & Reference",
  "- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md): Stack-agnostic design contract (control height scale, concentric radius math, Safe Area, OKLCH + APCA rules, cursor/focus/scrollbar rules). Use when porting TactUI principles to another stack or keeping it as a non-dependency reference.",
  "- [llms-full.txt](./llms-full.txt): Complete compact API reference for all exported Vue components (props, types, defaults, events, slots, ui parts).",
  "- [tokens.json](./tokens.json): Machine-readable JSON export of all built-in presets, semantic colors, and resolved CSS tokens.",
  "- [AGENTS.md](./AGENTS.md): Repository rules and QA commands (`test:ui`, `test:a11y`, `test:geometry`, `check:pkg`, `check:size`).",
  "- [skills/tact-ui/SKILL.md](./skills/tact-ui/SKILL.md): Portable Agent Skill supporting both direct package consumption and reference-only usage.",
  "",
  "## Quick Setup (Vue / Nuxt)",
  "Import the theme once, in the Tailwind CSS entry of the app (not from JavaScript: Tailwind would not generate the utilities):",
  "```css",
  '@import "tailwindcss";',
  '@import "tact-ui/theme.css";',
  "```",
  "```ts",
  'import { TactProvider, TactButton, resolveUiTheme } from "tact-ui"',
  "```",
  ""
]

for (const groupKey of ["app", "ui", "base", "blocks", "layouts", "skeleton"]) {
  const list = grouped.get(groupKey)
  if (!list?.length) continue
  llmsLines.push(`## ${GROUP_LABELS[groupKey] ?? groupKey}`, ...list.map(describe), "")
}

for (const [pkg, list] of addons) {
  const requirements = readRequirements(list[0].group)
  const needs = requirements.length ? `, needs ${requirements.join(" and ")}` : ""
  llmsLines.push(`## Optional: ${pkg}`)
  llmsLines.push(`Import from \`${pkg}\`${needs}.`, ...list.map(describe), "")
}

writeFileSync(resolve(rootDir, "llms.txt"), llmsLines.join("\n"), "utf8")

const fullLines = [
  "# TactUI — Full Component API Reference",
  "",
  "> Auto-generated from `src/index.ts` and component SFCs via `pnpm build:ai`. The optional addons come last.",
  ""
]

for (const item of catalog) {
  fullLines.push(`## ${item.name}`)
  const origin = item.pkg ? `Import: \`${item.pkg}\`` : `Group: \`${item.group}\``
  fullLines.push(`Source: \`${item.source}\` | ${origin}`)
  if (item.props.length) {
    fullLines.push("Props:")
    for (const p of item.props) {
      const req = p.required ? " (required)" : ""
      const def = p.initial ? ` = ${p.initial}` : ""
      fullLines.push(`- \`${p.name}\`${req}: \`${p.type.replace(/\s+/g, " ")}\`${def}`)
    }
  }
  if (item.events.length) {
    fullLines.push(`Events: ${item.events.map((e) => `\`${e}\``).join(", ")}`)
  }
  if (item.slots.length) {
    fullLines.push(`Slots: ${item.slots.map((s) => `\`${s}\``).join(", ")}`)
  }
  if (item.parts.length) {
    fullLines.push(`UI parts: ${item.parts.map((p) => `\`${p}\``).join(", ")}`)
  }
  fullLines.push("")
}

writeFileSync(resolve(rootDir, "llms-full.txt"), fullLines.join("\n"), "utf8")

const distThemePath = resolve(rootDir, "dist/lib/theme.js")
const distDesignPath = resolve(rootDir, "dist/lib/design.js")
if (existsSync(distThemePath) && existsSync(distDesignPath)) {
  const { uiPresets, resolveUiTheme, uiThemeTokens, hues } = await import(
    "file://" + distThemePath.replaceAll("\\", "/")
  )
  const { semanticColors, darkDefaults, fontPresets, motionPresets } = await import(
    "file://" + distDesignPath.replaceAll("\\", "/")
  )

  const presetsPayload = Object.fromEntries(
    Object.keys(uiPresets).map((preset) => {
      const resolved = resolveUiTheme({ preset })
      return [
        preset,
        {
          config: resolved,
          tokens: uiThemeTokens(resolved)
        }
      ]
    })
  )

  const tokensJson = {
    $schema: "https://design-tokens.github.io/community-group/format/",
    name: "tact-ui",
    neutrals: hues,
    semanticColors: {
      light: semanticColors,
      dark: darkDefaults
    },
    fontPresets,
    motionPresets,
    presets: presetsPayload
  }

  writeFileSync(resolve(rootDir, "tokens.json"), JSON.stringify(tokensJson, null, 2) + "\n", "utf8")
}

console.log(`Generated llms.txt, llms-full.txt (${catalog.length} components), and tokens.json`)
