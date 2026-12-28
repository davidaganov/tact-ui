import { uiCuratedThemes } from "../../../src/lib/curatedThemes"
import type { UiPreset } from "../../../src/types/theme.interface"
import { resolveThemeStudioDraft, type ThemeStudioDraft } from "./draft"

export type CuratedThemeGroup = "services" | "popular"
export type BuiltinPresetGroup = "ours" | "satire"

export const BUILTIN_PRESET_GROUPS: Record<BuiltinPresetGroup, readonly UiPreset[]> = {
  ours: ["minimal", "soft", "glass", "studio", "terminal", "bold", "native", "luxury", "cockpit"],
  satire: ["win95", "web3", "neuroslop"]
}

export interface CuratedTheme {
  id: string
  label: string
  group: CuratedThemeGroup
  draft: ThemeStudioDraft
}

const SERVICES = new Set(["supabase", "claude", "vercel", "twitter"])

/** The themes of the library as drafts of the studio */
export const CURATED_THEMES: readonly CuratedTheme[] = uiCuratedThemes.map(
  ({ id, label, theme: { preset = "minimal", ...overrides }, tokens }) => ({
    id,
    label,
    group: SERVICES.has(id) ? "services" : "popular",
    draft: { version: 2, basePreset: preset, overrides: { ...overrides, tokens } }
  })
)

export function resolveCuratedTheme(entry: CuratedTheme) {
  return resolveThemeStudioDraft(entry.draft)
}
