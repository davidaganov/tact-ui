import { describe, expect, it } from "vitest"
import { CURATED_THEMES, resolveCuratedTheme } from "../playground/src/themeStudio/curatedThemes"
import { auditUiTheme, resolveUiTheme, uiCuratedThemes, uiPresets, uiThemeTokens } from "../src"

describe("built-in and curated themes audit", () => {
  it("scores 100/100 with zero issues for every built-in preset", () => {
    for (const key of Object.keys(uiPresets) as (keyof typeof uiPresets)[]) {
      const report = auditUiTheme(resolveUiTheme({ preset: key }))
      expect(report.issues, key).toEqual([])
      expect(report.score, key).toBe(100)
    }
  })

  it("sets only tokens that exist, with values that CSS understands", () => {
    const known = Object.keys(uiThemeTokens(resolveUiTheme({ preset: "minimal" })))
    for (const { id, tokens = {} } of uiCuratedThemes) {
      expect(known, id).toEqual(expect.arrayContaining(Object.keys(tokens)))
      // `light-dark()` takes colors, but no whole shadow
      expect(Object.values(tokens).join(), id).not.toMatch(/light-dark\([^#rc]/)
    }
  })

  it("scores 100/100 with zero issues for every curated theme", () => {
    for (const entry of CURATED_THEMES) {
      const report = auditUiTheme(resolveCuratedTheme(entry), entry.draft.overrides.tokens)
      expect(report.issues, entry.id).toEqual([])
      expect(report.score, entry.id).toBe(100)
    }
  })
})
