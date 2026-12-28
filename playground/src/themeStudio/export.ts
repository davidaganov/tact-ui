import { formatHex, parse as parseColor } from "culori"
import { uiThemeCss } from "../../../src/lib/theme"
import type { UiTheme } from "../../../src/types/theme.interface"
import { type ThemeStudioDraft, themeStudioDraftToConfig } from "./draft"

export type StudioExportFormat = "config" | "css" | "json"

export const STUDIO_IMPORT_MAX_BYTES = 65_536

export const STUDIO_EXPORT_FILES = {
  config: "ui.config.ts",
  css: "theme.css",
  json: "tact-theme.json"
} as const

const invalidImport = () => new Error("Invalid theme document")
const tsWrapper =
  /^(?:import\s*\{\s*defineUiKitConfig\s*\}\s*from\s*(?:"tact-ui"|'tact-ui')\s*;?\s*)?export\s+default\s+defineUiKitConfig\s*\(([\s\S]+)\)\s*;?$/

const blockedKeys = new Set(["__proto__", "prototype", "constructor"])

/** Parse data only. A .ts file is accepted solely in the exact JSON wrapper emitted by TactUI. */
export function parseStudioImport(source: string): unknown {
  if (new TextEncoder().encode(source).length > STUDIO_IMPORT_MAX_BYTES) throw invalidImport()
  const text = source.trim()
  const match = tsWrapper.exec(text)
  const parsed: unknown = JSON.parse(match?.[1] ?? text, (key: string, value: unknown) => {
    if (blockedKeys.has(key)) throw invalidImport()
    return value
  })
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw invalidImport()

  // Bound the nesting before the theme validator or Vue traverses the document.
  const pending = [{ value: parsed, depth: 0 }]
  while (pending.length) {
    const entry = pending.pop()
    if (!entry || entry.depth > 16) throw invalidImport()
    for (const value of Object.values(entry.value)) {
      if (value && typeof value === "object") pending.push({ value, depth: entry.depth + 1 })
    }
  }
  return parsed
}

const toHexColor = (raw: string): string | null => {
  const cleaned = raw
    .trim()
    .replace(/!important$/i, "")
    .trim()
  const direct = parseColor(cleaned)
  if (direct) return formatHex(direct)
  // Support shadcn-style space-separated HSL triplets like "262 83% 58%"
  if (/^\d+(?:\.\d+)?\s+\d+(?:\.\d+)?%\s+\d+(?:\.\d+)?%$/.test(cleaned)) {
    const hsl = parseColor(`hsl(${cleaned})`)
    if (hsl) return formatHex(hsl)
  }
  return null
}

const ROLE_MAP: Record<string, string> = {
  "--primary": "primary",
  "--ui-primary": "primary",
  "--secondary": "secondary",
  "--ui-secondary": "secondary",
  "--success": "success",
  "--ui-success": "success",
  "--warning": "warning",
  "--ui-warning": "warning",
  "--destructive": "danger",
  "--danger": "danger",
  "--ui-danger": "danger",
  "--info": "info",
  "--ui-info": "info"
}

/** The variables of the light and of the dark scheme, by the selectors around them */
const readVariables = (css: string) => {
  const schemes = { light: new Map<string, string>(), dark: new Map<string, string>() }
  const selectors: string[] = []
  let part = ""
  const addDeclaration = () => {
    const [, key, value] = /^\s*(--[a-z0-9-]+)\s*:([\s\S]*)$/i.exec(part) ?? []
    part = ""
    if (!key || !value?.trim()) return
    const isDark = selectors.some((selector) => /dark/i.test(selector))
    schemes[isDark ? "dark" : "light"].set(key.toLowerCase(), value.trim())
  }
  for (const char of css.replace(/\/\*[\s\S]*?\*\//g, "")) {
    if (char === "{") {
      selectors.push(part)
      part = ""
    } else if (char === ";" || char === "}") {
      // The last declaration of a block needs no semicolon
      addDeclaration()
      if (char === "}") selectors.pop()
    } else {
      part += char
    }
  }
  addDeclaration()
  return schemes
}

const readRoles = (variables: Map<string, string>) =>
  Object.fromEntries(
    [...variables].flatMap(([key, value]) => {
      const hex = ROLE_MAP[key] && toHexColor(value)
      return hex ? [[ROLE_MAP[key], hex]] : []
    })
  )

/** Parses pasted JSON, defineUiKitConfig(...), or CSS (:root { --primary: ...; --ui-*: ...; } .dark { ... }). */
export function parseStudioPasteImport(source: string): unknown {
  const trimmed = source.trim()
  if (!trimmed) throw invalidImport()
  if (trimmed.startsWith("{") || trimmed.startsWith("export") || trimmed.startsWith("import")) {
    return parseStudioImport(trimmed)
  }

  const { light, dark } = readVariables(trimmed)
  const { primary: accent, ...colors } = readRoles(light)
  const darkColors = readRoles(dark)
  const tokens: Record<string, string> = {}
  for (const [key, value] of light) {
    if (ROLE_MAP[key]) continue
    // A token has one value for both schemes, and only colors can hold two
    const other = dark.get(key)
    const isPair = other && other !== value && toHexColor(value) && toHexColor(other)
    const token = isPair ? `light-dark(${value}, ${other})` : value
    if (safeCssDeclaration([key, token])) tokens[key] = token
  }

  if (
    ![{ ...(accent && { accent }) }, colors, darkColors, tokens].some(
      (part) => Object.keys(part).length
    )
  ) {
    throw invalidImport()
  }

  return {
    ...(accent ? { accent } : {}),
    ...(Object.keys(colors).length ? { colors } : {}),
    ...(Object.keys(darkColors).length ? { darkColors } : {}),
    ...(Object.keys(tokens).length ? { tokens } : {})
  }
}

const tokenKey = /^--ui-[a-z0-9-]{1,60}$/
const blockedCssValue = /[;{}@\\<>]|\/\*|\*\/|\b(?:url|image|image-set|src|paint|expression)\s*\(/i

export function safeCssDeclaration([key, value]: [string, string]) {
  if (!tokenKey.test(key) || !value.trim() || value.length > 512 || blockedCssValue.test(value))
    return false
  let parens = 0
  let quote: string | null = null
  for (const character of value) {
    if (character.charCodeAt(0) < 32) return false
    if (quote) {
      if (character === quote) quote = null
    } else if (character === "'" || character === '"') {
      quote = character
    } else if (character === "(") {
      parens += 1
    } else if (character === ")") {
      parens -= 1
      if (parens < 0) return false
    }
  }
  return !quote && parens === 0
}

const formatDeclarations = (entries: [string, string][]) =>
  entries.map(([key, value]) => `  ${key}: ${value};\n`).join("")

export function studioCss(theme: UiTheme, tokens?: Record<string, string>) {
  const entries = Object.entries(tokens ?? {})
  const safe = entries.filter(safeCssDeclaration)
  return {
    code: uiThemeCss(theme) + (safe.length ? "\n:root {\n" + formatDeclarations(safe) + "}\n" : ""),
    skipped: entries.length - safe.length
  }
}

export function studioExport(format: StudioExportFormat, draft: ThemeStudioDraft, theme: UiTheme) {
  if (format === "css") return studioCss(theme, draft.overrides.tokens).code
  if (format === "json") return JSON.stringify(draft, null, 2) + "\n"
  return (
    'import { defineUiKitConfig } from "tact-ui"\n\nexport default defineUiKitConfig(' +
    JSON.stringify(themeStudioDraftToConfig(draft), null, 2) +
    ")\n"
  )
}
