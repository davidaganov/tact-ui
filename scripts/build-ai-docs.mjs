import { existsSync, writeFileSync } from "node:fs"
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

const catalog = buildCatalog()
const grouped = new Map()
for (const entry of catalog) {
  const list = grouped.get(entry.group) ?? []
  list.push(entry)
  grouped.set(entry.group, list)
}

const llmsLines = [
  "# Pure UI",
  "",
  "> Themeable Vue 3 + Reka UI + Tailwind CSS v4 component library and framework-agnostic design system (OKLCH palettes, WCAG 2.2 + APCA contrast, concentric radii, unified 4px control sizing, overlay scrollbars, pointer-aware focus).",
  "",
  "## Documentation & Reference",
  "- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md): Stack-agnostic design contract (control height scale, concentric radius math, Safe Area, OKLCH + APCA rules, cursor/focus/scrollbar rules). Use when porting Pure UI principles to another stack or keeping it as a non-dependency reference.",
  "- [llms-full.txt](./llms-full.txt): Complete compact API reference for all exported Vue components (props, types, defaults, events, slots, ui parts).",
  "- [tokens.json](./tokens.json): Machine-readable JSON export of all 8 presets, semantic colors, and resolved CSS tokens.",
  "- [AGENTS.md](./AGENTS.md): Repository rules and QA commands (`test:ui`, `test:a11y`, `test:geometry`, `check:pkg`, `check:size`).",
  "- [skills/pure-ui/SKILL.md](./skills/pure-ui/SKILL.md): Portable Agent Skill supporting both direct package consumption and reference-only usage.",
  "",
  "## Quick Setup (Vue / Nuxt)",
  "Import the theme once, in the Tailwind CSS entry of the app (not from JavaScript: Tailwind would not generate the utilities):",
  "```css",
  '@import "tailwindcss";',
  '@import "@davidaganov/pure-ui/theme.css";',
  "```",
  "```ts",
  'import { AppKitProvider, UiButton, resolveUiTheme } from "@davidaganov/pure-ui"',
  "```",
  ""
]

for (const groupKey of ["app", "ui", "base", "blocks", "layouts", "skeleton"]) {
  const list = grouped.get(groupKey)
  if (!list?.length) continue
  llmsLines.push(`## ${GROUP_LABELS[groupKey] ?? groupKey}`)
  for (const item of list) {
    const propNames = item.props
      .filter((p) => !["ui", "class", "id", "testId"].includes(p.name))
      .slice(0, 6)
      .map((p) => p.name)
    const partsHint = item.parts.length ? `; ui parts: ${item.parts.join(", ")}` : ""
    const summary = propNames.length
      ? `Props: ${propNames.join(", ")}${partsHint}.`
      : "Primitive component."
    llmsLines.push(`- [${item.name}](./${item.source}): ${summary}`)
  }
  llmsLines.push("")
}

writeFileSync(resolve(rootDir, "llms.txt"), llmsLines.join("\n"), "utf8")

const fullLines = [
  "# Pure UI — Full Component API Reference",
  "",
  "> Auto-generated from `src/index.ts` and component SFCs via `pnpm build:ai`.",
  ""
]

for (const item of catalog) {
  fullLines.push(`## ${item.name}`)
  fullLines.push(`Source: \`${item.source}\` | Group: \`${item.group}\``)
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
    name: "pure-ui",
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
