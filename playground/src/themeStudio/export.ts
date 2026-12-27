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

/** Parses pasted JSON, defineUiKitConfig(...), or a CSS block (:root { --primary: ...; --ui-*: ...; }). */
export function parseStudioPasteImport(source: string): unknown {
  const trimmed = source.trim()
  if (!trimmed) throw invalidImport()
  if (trimmed.startsWith("{") || trimmed.startsWith("export") || trimmed.startsWith("import")) {
    return parseStudioImport(trimmed)
  }

  const decls = [...trimmed.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;{}]+);/gi)]
  if (decls.length === 0) throw invalidImport()

  const colors: Record<string, string> = {}
  const tokens: Record<string, string> = {}
  let accent: string | undefined

  const ROLE_MAP: Record<string, string> = {
    "--primary": "accent",
    "--ui-primary": "accent",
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

  for (const [, rawKey, rawVal] of decls) {
    if (!rawKey || !rawVal) continue
    const key = rawKey.toLowerCase()
    const val = rawVal.trim()
    const mapped = ROLE_MAP[key]
    if (mapped) {
      const hex = toHexColor(val)
      if (hex) {
        if (mapped === "accent") accent = hex
        else colors[mapped] = hex
      }
      continue
    }
    if (safeCssDeclaration([key, val])) {
      tokens[key] = val
    }
  }

  if (!accent && Object.keys(colors).length === 0 && Object.keys(tokens).length === 0) {
    throw invalidImport()
  }

  return {
    ...(accent ? { accent } : {}),
    ...(Object.keys(colors).length ? { colors } : {}),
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
