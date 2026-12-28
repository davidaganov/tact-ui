import { describe, expect, it } from "vitest"
import { auditUiTheme, resolveUiTheme } from "../src"

describe("auditUiTheme", () => {
  it("flags low contrast colors and non-concentric radii", () => {
    const badTheme = resolveUiTheme({
      preset: "glass",
      accent: "#d4d4d8",
      shape: { button: "none", card: "xl" },
      typography: { scale: 0.75, headingWeight: 400, bodyWeight: 400 }
    })

    const report = auditUiTheme(badTheme)
    expect(report.score).toBeLessThan(100)
    expect(report.issues.some((i) => i.category === "contrast")).toBe(true)
    expect(report.issues.some((i) => i.id === "radius-concentric-mismatch")).toBe(true)
    expect(report.issues.some((i) => i.id === "type-weight-hierarchy")).toBe(true)
  })

  it("looks at the colors that the app sets itself", () => {
    const theme = resolveUiTheme({ preset: "minimal" })
    const codesOf = (tokens: Record<string, string>) =>
      auditUiTheme(theme, tokens).issues.map(({ code, scheme }) => `${code} ${scheme}`)
    expect(codesOf({})).toEqual([])
    expect(codesOf({ "--ui-surface": "light-dark(#000, #26292e)" })).toContain(
      "contrast-text light"
    )
    expect(codesOf({ "--ui-surface": "light-dark(#ffffff, #5a6fe0)" })).toContain(
      "contrast-surface dark"
    )
    expect(codesOf({ "--ui-fg-500": "color-mix(in srgb, var(--ui-fg) 40%, white)" })).toContain(
      "contrast-text light"
    )
  })

  it("scores well-formed presets cleanly", () => {
    const report = auditUiTheme(resolveUiTheme({ preset: "soft" }))
    expect(report.checksRun).toBeGreaterThan(20)
    expect(report.errors).toBe(0)
  })
})
