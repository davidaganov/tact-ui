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

  it("scores well-formed presets cleanly", () => {
    const report = auditUiTheme(resolveUiTheme({ preset: "soft" }))
    expect(report.checksRun).toBeGreaterThan(20)
    expect(report.errors).toBe(0)
  })
})
