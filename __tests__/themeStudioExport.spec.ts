import { describe, expect, it } from "vitest"
import { parseThemeStudioDraft, type ThemeStudioDraft } from "../playground/src/themeStudio/draft"
import { parseStudioImport, studioCss, studioExport } from "../playground/src/themeStudio/export"
import { resolveUiTheme, uiThemeCss } from "../src/lib/theme"

const draft: ThemeStudioDraft = {
  version: 2,
  basePreset: "soft",
  overrides: {
    shape: { button: "pill" },
    darkColors: { primary: "#8855ff" },
    components: { Button: { ui: { root: "shadow-2" } } },
    tokens: { "--ui-control-px-md": "calc(12px + 4px)" }
  }
}

const theme = resolveUiTheme({ ...draft.overrides, preset: draft.basePreset })

describe("Theme Studio export", () => {
  it("round-trips v2 JSON without flattening explicit overrides into preset defaults", () => {
    const json = studioExport("json", draft, theme)
    expect(parseThemeStudioDraft(parseStudioImport(json))).toEqual(draft)
    expect(JSON.parse(json).overrides).not.toHaveProperty("density")
  })

  it("round-trips exportable TS config with the same component and token overlays", () => {
    const config = studioExport("config", draft, theme)
    const imported = parseThemeStudioDraft(parseStudioImport(config))

    expect(config).toContain('import { defineUiKitConfig } from "tact-ui"')
    expect(imported).toEqual(draft)
  })

  it("accepts legacy plain JSON or strict legacy TS wrappers", () => {
    const legacy = { preset: "soft", density: "compact", accent: "#445566" }
    const payload = JSON.stringify(legacy)
    expect(parseStudioImport(payload)).toEqual(legacy)
    expect(parseStudioImport(`export default defineUiKitConfig(${payload});`)).toEqual(legacy)
    expect(parseThemeStudioDraft(parseStudioImport(payload))).not.toBeNull()
  })

  it("rejects executable syntax, malicious keys, deep objects, and oversized files", () => {
    expect(() =>
      parseStudioImport('console.log("run"); export default defineUiKitConfig({})')
    ).toThrow()
    expect(() =>
      parseStudioImport("export default defineUiKitConfig({ accent: myAccent })")
    ).toThrow()
    expect(() => parseStudioImport('{"a":{"__proto__":{"isAdmin":true}}}')).toThrow()
    expect(() => parseStudioImport("[".repeat(4) + "]".repeat(4))).toThrow()
    expect(() => parseStudioImport('{"a":'.repeat(20) + "0" + "}".repeat(20))).toThrow()
    expect(() => parseStudioImport(JSON.stringify({ text: "é".repeat(40_000) }))).toThrow()
  })

  it("uses the theme engine for CSS; appends only scoped, inert declarations after base tokens", () => {
    const { code, skipped } = studioCss(theme, {
      ...draft.overrides.tokens,
      "--ui-shadow-1": "0 0 3px rgb(0 0 0 / .16)",
      "--ui-extra": 'url("https://example.test/test")',
      "--ui-breakout": "0; } body { opacity:0",
      "--ui-unclosed": "calc(12px",
      "--other-namespace": "yes"
    })
    expect(code.startsWith(uiThemeCss(theme))).toBe(true)
    expect(code).toContain("--ui-control-px-md: calc(12px + 4px);")
    expect(code).toContain("--ui-shadow-1: 0 0 3px rgb(0 0 0 / .16);")
    expect(studioExport("css", draft, theme)).toBe(
      studioExport("css", { ...draft, overrides: { ...draft.overrides, components: {} } }, theme)
    )
    expect(code).toMatch(/--ui-primary: light-dark\([^;]+#8855ff\);/)
    expect(code).not.toContain("--ui-breakout")
    expect(code).not.toContain("--ui-extra")
    expect(skipped).toBe(4)
  })
})
