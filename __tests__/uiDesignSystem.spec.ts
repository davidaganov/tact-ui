import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import {
  auditUiTheme,
  resolveUiTheme,
  TactAlert,
  TactButton,
  TactCard,
  TactInput,
  TactKbd,
  TactPillGroup,
  TactSelect,
  TactStatusBadge,
  TactTabStrip,
  type UiPreset,
  uiPresets
} from "../src"

const PRESETS = Object.keys(uiPresets) as UiPreset[]
const RADII = ["none", "sm", "md", "lg", "xl", "full"] as const
const DENSITIES = ["compact", "normal", "comfortable"] as const
const NEUTRALS = ["gray", "zinc", "slate", "stone", "sand", "midnight"] as const
const ELEVATIONS = ["flat", "subtle", "raised"] as const

const formatIssues = (issues: ReturnType<typeof auditUiTheme>["issues"]) =>
  issues.map((i) => `[${i.severity}] ${i.id} (${i.metric}): ${i.title}`).join("\n")

describe("UI Design System Audit (100% contract)", () => {
  describe("full matrix: all presets × radii × densities pass at 100/100", () => {
    for (const preset of PRESETS) {
      for (const radius of RADII) {
        for (const density of DENSITIES) {
          it(`${preset} × radius="${radius}" × density="${density}"`, () => {
            const report = auditUiTheme(resolveUiTheme({ preset, radius, density }))
            expect(report.checksRun).toBeGreaterThanOrEqual(45)
            expect(report.errors, formatIssues(report.issues)).toBe(0)
            expect(report.warnings, formatIssues(report.issues)).toBe(0)
            expect(report.score, formatIssues(report.issues)).toBe(100)
          })
        }
      }
    }
  })

  describe("full matrix: all presets × neutrals pass at 100/100", () => {
    for (const preset of PRESETS) {
      for (const neutral of NEUTRALS) {
        it(`${preset} × neutral="${neutral}"`, () => {
          const report = auditUiTheme(resolveUiTheme({ preset, neutral }))
          expect(report.score, formatIssues(report.issues)).toBe(100)
        })
      }
    }
  })

  describe("full matrix: all presets × elevations pass at 100/100", () => {
    for (const preset of PRESETS) {
      for (const elevation of ELEVATIONS) {
        it(`${preset} × elevation="${elevation}"`, () => {
          const report = auditUiTheme(resolveUiTheme({ preset, elevation }))
          expect(report.score, formatIssues(report.issues)).toBe(100)
        })
      }
    }
  })

  it("checks every combination of built-in theme axes", () => {
    const failures: string[] = []
    for (const preset of PRESETS)
      for (const radius of ["none", "sm", "md", "lg", "xl", "full"] as const)
        for (const density of ["compact", "normal", "comfortable"] as const)
          for (const neutral of NEUTRALS)
            for (const elevation of ["flat", "subtle", "raised"] as const) {
              const report = auditUiTheme(
                resolveUiTheme({ preset, radius, density, neutral, elevation })
              )
              if (report.score !== 100)
                failures.push(
                  [preset, radius, density, neutral, elevation, formatIssues(report.issues)].join(
                    " / "
                  )
                )
            }
    expect(failures.slice(0, 12), `${failures.length} failed combinations`).toEqual([])
  }, 15_000)

  describe("regression guards catch design-system violations", () => {
    it("checks the emitted soft contrast pair", () => {
      const result = auditUiTheme(resolveUiTheme(), {
        "--ui-primary-light": "light-dark(#ffffff,#112233)",
        "--ui-primary-ink": "light-dark(#000000,#112233)"
      })
      expect(result.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            code: "contrast-soft",
            scheme: "dark",
            role: "primary",
            metric: "1.00:1"
          })
        ])
      )
    })

    it("checks separation against a tinted panel", () => {
      const result = auditUiTheme(resolveUiTheme({ surface: { style: "tinted" } }), {
        "--ui-primary-50": "#ffffff",
        "--ui-primary": "#ffffff"
      })
      expect(result.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: "contrast-surface", scheme: "light", role: "primary" })
        ])
      )
    })
    it("flags non-pill badges whose radius matches or exceeds card radius", () => {
      const report = auditUiTheme(
        resolveUiTheme({
          preset: "minimal",
          shape: { card: "md", badge: "md" }
        })
      )
      expect(report.issues.some((i) => i.code === "radius-badge-proportion")).toBe(true)
    })

    it("flags collapsed or inverted global radius scales", () => {
      const report = auditUiTheme(resolveUiTheme({ preset: "minimal" }), {
        "--ui-radius-xs": "8px",
        "--ui-radius-md": "8px",
        "--ui-radius-xl": "8px"
      })
      expect(report.issues.some((i) => i.code === "radius-scale-monotonic")).toBe(true)
    })

    it("flags nested control radius collapsing inside rounded shell", () => {
      const report = auditUiTheme(resolveUiTheme({ preset: "minimal", radius: "md" }), {
        "--ui-control-inset-md": "6px"
      })
      expect(report.issues.some((i) => i.code === "radius-nested-collapse")).toBe(true)
    })

    it("flags card corner radius intruding into content safe area", () => {
      const report = auditUiTheme(resolveUiTheme({ preset: "minimal", density: "compact" }), {
        "--ui-card-radius": "32px"
      })
      expect(report.issues.some((i) => i.code === "radius-corner-intrusion")).toBe(true)
    })

    it("flags outer card padding tighter than inner gap", () => {
      const report = auditUiTheme(resolveUiTheme({ preset: "minimal" }), {
        "--ui-card-padding": "8px",
        "--ui-gap": "16px"
      })
      expect(report.issues.some((i) => i.code === "spacing-outer-inner-ratio")).toBe(true)
    })

    it("flags off-grid spacing tokens", () => {
      const report = auditUiTheme(resolveUiTheme({ preset: "minimal" }), {
        "--ui-card-padding": "15px"
      })
      expect(report.issues.some((i) => i.code === "spacing-grid-alignment")).toBe(true)
    })

    it("flags misaligned button and input heights", () => {
      const report = auditUiTheme(resolveUiTheme({ preset: "minimal" }), {
        "--ui-button-height-md": "40px",
        "--ui-input-height-md": "44px"
      })
      expect(report.issues.some((i) => i.code === "spacing-control-alignment")).toBe(true)
    })

    it("flags undersized default control height", () => {
      const report = auditUiTheme(resolveUiTheme({ preset: "minimal" }), {
        "--ui-button-height-md": "28px",
        "--ui-input-height-md": "28px"
      })
      expect(report.issues.some((i) => i.code === "spacing-touch-target")).toBe(true)
    })

    it("flags control inset that exceeds text padding or crushes inner height", () => {
      const report = auditUiTheme(resolveUiTheme({ preset: "minimal" }), {
        "--ui-control-inset-sm": "10px",
        "--ui-control-px-sm": "8px"
      })
      expect(report.issues.some((i) => i.code === "spacing-control-inset")).toBe(true)
    })
  })

  describe("layout stability: controls keep a constant border across variants and states", () => {
    const hasBorderClass = (classes: string[]) => classes.includes("border")

    it("TactButton keeps border across all variants and pressed toggle states", () => {
      for (const variant of ["solid", "soft", "outline", "ghost", "link"] as const) {
        const wrapper = mount(TactButton, { props: { variant }, slots: { default: "Action" } })
        expect(hasBorderClass(wrapper.classes()), `TactButton variant="${variant}"`).toBe(true)
      }
      for (const pressed of [false, true]) {
        const wrapper = mount(TactButton, { props: { pressed }, slots: { default: "Toggle" } })
        expect(hasBorderClass(wrapper.classes()), `TactButton pressed=${pressed}`).toBe(true)
      }
    })

    it("TactStatusBadge keeps border across all variants", () => {
      for (const variant of ["soft", "solid", "outline", "dot"] as const) {
        const wrapper = mount(TactStatusBadge, { props: { label: "Status", variant } })
        expect(hasBorderClass(wrapper.classes()), `TactStatusBadge variant="${variant}"`).toBe(true)
      }
    })

    it("TactSelect keeps border across all variants", () => {
      const options = [{ value: "a", label: "Alpha" }]
      for (const variant of ["outlined", "filled", "ghost"] as const) {
        const wrapper = mount(TactSelect, { props: { modelValue: "a", options, variant } })
        const trigger = wrapper.find('[role="combobox"]')
        expect(hasBorderClass(trigger.classes()), `TactSelect variant="${variant}"`).toBe(true)
      }
    })

    it("TactInput keeps border across boxed variants", () => {
      for (const variant of ["outlined", "filled", "ghost"] as const) {
        const wrapper = mount(TactInput, { props: { modelValue: "", variant } })
        expect(hasBorderClass(wrapper.classes()), `TactInput variant="${variant}"`).toBe(true)
      }
    })

    it("TactTabStrip keeps border across boxed container variants", () => {
      const options = [
        { value: "a", label: "One" },
        { value: "b", label: "Two" }
      ]
      for (const variant of ["segmented", "outlined", "subtle", "pill"] as const) {
        const wrapper = mount(TactTabStrip, { props: { modelValue: "a", options, variant } })
        expect(hasBorderClass(wrapper.classes()), `TactTabStrip variant="${variant}"`).toBe(true)
      }
    })

    it("TactPillGroup keeps border on both selected and unselected items", () => {
      const options = [
        { value: "a", label: "One" },
        { value: "b", label: "Two" }
      ]
      for (const variant of ["filter", "soft", "editor"] as const) {
        const wrapper = mount(TactPillGroup, { props: { modelValue: "a", options, variant } })
        const items = wrapper.findAll('[role="group"] > div')
        expect(items.length).toBe(2)
        for (const item of items) {
          expect(hasBorderClass(item.classes()), `TactPillGroup variant="${variant}"`).toBe(true)
        }
      }
    })

    it("TactKbd, TactAlert, and TactCard keep border across all variants", () => {
      for (const variant of ["outline", "soft"] as const) {
        const wrapper = mount(TactKbd, { props: { variant }, slots: { default: "K" } })
        expect(hasBorderClass(wrapper.classes()), `TactKbd variant="${variant}"`).toBe(true)
      }
      for (const variant of ["soft", "solid", "outline", "accent"] as const) {
        const wrapper = mount(TactAlert, { props: { variant, title: "Notice" } })
        expect(hasBorderClass(wrapper.classes()), `TactAlert variant="${variant}"`).toBe(true)
      }
      for (const variant of [
        "flat",
        "outlined",
        "elevated",
        "tinted",
        "pastel",
        "gradient",
        "glass"
      ] as const) {
        const wrapper = mount(TactCard, { props: { variant }, slots: { default: "Card" } })
        expect(hasBorderClass(wrapper.classes()), `TactCard variant="${variant}"`).toBe(true)
      }
    })
  })
})
