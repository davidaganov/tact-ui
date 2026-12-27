import { describe, expect, it } from "vitest"
import {
  parseLegacyThemeCollection,
  parseThemeStudioDraft,
  resolveThemeStudioDraft,
  themeStudioDraftToConfig,
  useThemeStudioDraft
} from "../playground/src/themeStudio/draft"
import { resolveUiTheme, uiPresets, uiThemeTokens } from "../src/lib/theme"
import type { UiPreset } from "../src/types/theme.interface"

const initial = resolveUiTheme({ preset: "soft" })
const editor = () => useThemeStudioDraft(initial, { storage: false })

describe("theme studio drafts", () => {
  it("rebases the defaults but preserves explicit component, light and dark settings", () => {
    const studio = editor()
    studio.set(["shape", "button"], "full")
    studio.set(["darkColors", "info"], "#334455")
    studio.set(["colors", "info"], "#112233")
    studio.set(["components", "Button", "ui", "root"], "font-semibold")
    studio.set(["tokens", "--ui-test-tone"], "0.25rem")
    studio.rebase("terminal")

    expect(studio.theme.value).toMatchObject({
      preset: "terminal",
      density: uiPresets.terminal.density,
      shape: { button: "full" },
      colors: { info: "#112233" },
      darkColors: { info: "#334455" }
    })
    expect(studio.components.value?.Button?.ui?.root).toBe("font-semibold")
    expect(studio.tokens.value?.["--ui-test-tone"]).toBe("0.25rem")
    studio.reset(["darkColors", "info"])
    expect(studio.theme.value.darkColors.info).toBeUndefined()
    expect(studio.theme.value.colors.info).toBe("#112233")
    expect(studio.hasOverride(["darkColors"])).toBe(false)
  })

  it("normalizes full snapshots from all previous presets without changing tokens", () => {
    for (const preset of Object.keys(uiPresets) as UiPreset[]) {
      const snapshot = resolveUiTheme({
        preset,
        shape: { dialog: "xl" },
        darkColors: { custom: "#123321" },
        colors: { custom: "#345678" },
        typography: { body: "Inter", bodyWeight: 500 }
      })
      const migration = parseThemeStudioDraft(JSON.parse(JSON.stringify(snapshot)))
      expect(migration?.overrides.density).toBeUndefined()
      expect(resolveThemeStudioDraft(migration!)).toEqual(snapshot)
      expect(uiThemeTokens(themeStudioDraftToConfig(migration!))).toEqual(uiThemeTokens(snapshot))
    }
  })

  it("keeps a deliberate override that equals its original preset default", () => {
    const studio = editor()
    studio.set(["density"], initial.density)
    const draft = parseThemeStudioDraft(JSON.parse(JSON.stringify(studio.draft.value)))
    expect(draft?.overrides.density).toBe(initial.density)
    studio.rebase("terminal")
    expect(studio.theme.value.density).toBe(initial.density)
    studio.reset(["density"])
    expect(studio.theme.value.density).toBe(uiPresets.terminal.density)
  })

  it("keeps imported overlays when an inspector replaces a resolved snapshot", () => {
    const studio = editor()
    const before = studio.draft.value
    studio.set(["components", "Input", "ui", "field"], "font-mono")
    const original = studio.theme.value
    studio.replaceTheme({ ...original, typography: { ...original.typography, scale: 1.15 } })
    expect(studio.components.value?.Input?.ui?.field).toBe("font-mono")
    expect(studio.draft.value.overrides.typography).toEqual({ scale: 1.15 })
    expect(original.typography.scale).toBe(1)
    expect(before.overrides).toEqual({})
  })

  it("groups a drag as one undo unit, supports redo and terminates the redo branch", () => {
    const studio = editor()
    studio.beginGesture()
    studio.set(["typography", "scale"], 1.1)
    studio.set(["typography", "scale"], 1.2)
    studio.set(["typography", "scale"], 1.3)
    studio.endGesture()
    studio.set(["radius"], "xl")
    studio.undo()
    expect(studio.theme.value.typography.scale).toBe(1.3)
    studio.undo()
    expect(studio.theme.value.typography.scale).toBe(initial.typography.scale)
    expect(studio.canUndo.value).toBe(false)
    studio.redo()
    expect(studio.theme.value.typography.scale).toBe(1.3)
    expect(studio.canRedo.value).toBe(true)
    studio.set(["density"], "compact")
    expect(studio.canRedo.value).toBe(false)
  })

  it("does not remove the redo branch for a gesture returning to its starting state", () => {
    const studio = editor()
    studio.set(["radius"], "xl")
    studio.undo()
    studio.beginGesture()
    studio.set(["radius"], "xl")
    studio.reset(["radius"])
    studio.endGesture()
    expect(studio.canRedo.value).toBe(true)
    expect(studio.canUndo.value).toBe(false)
  })

  it("autosaves a detached snapshot and restores it without creating history", () => {
    const values = new Map<string, string>()
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, value)
      }
    }
    const fresh = () => useThemeStudioDraft(initial, { storage })
    const studio = fresh()
    studio.set(["accent"], "#113355")
    studio.set(["darkColors", "primary"], "#668899")
    const reopened = fresh()
    expect(reopened.theme.value).toEqual(studio.theme.value)
    expect(reopened.canUndo.value).toBe(false)
    studio.reset(["darkColors", "primary"])
    expect(reopened.theme.value.darkColors.primary).toBe("#668899")
  })

  it("loads a v1 saved theme list without accepting invalid or future schema entries", () => {
    expect(
      parseLegacyThemeCollection([
        { name: "Saved", theme: initial },
        { name: "Broken", theme: { preset: "unknown" } },
        { name: "Future", draft: { version: 3, basePreset: "minimal", overrides: {} } }
      ])
    ).toEqual([{ name: "Saved", draft: { version: 2, basePreset: "soft", overrides: {} } }])
  })

  it("normalizes an imported light primary override so the accent knob still works", () => {
    const studio = editor()
    expect(
      studio.replace({ preset: "soft", colors: { primary: "#132537", custom: "#112233" } })
    ).toBe(true)
    expect(studio.theme.value.accent).toBe("#132537")
    studio.set(["accent"], "#223344")
    expect(studio.theme.value.accent).toBe("#223344")
    expect(studio.hasOverride(["colors", "primary"])).toBe(true)
    studio.reset(["colors", "primary"])
    expect(studio.theme.value.accent).toBe(initial.accent)
    expect(studio.theme.value.colors.custom).toBe("#112233")
  })

  it("preserves the in-memory draft when persistence fails, without claiming it was saved", () => {
    const studio = useThemeStudioDraft(initial, {
      storage: {
        getItem: () => "bad JSON",
        setItem: () => {
          throw new Error("quota")
        }
      }
    })
    expect(studio.storageStatus.value).toBe("invalid")
    studio.set(["accent"], "#112233")
    expect(studio.theme.value.accent).toBe("#112233")
    expect(studio.storageStatus.value).toBe("unavailable")
    expect(studio.save()).toBe(false)
  })

  it("rejects unknown presets, improperly typed fields and unsafe paths/values without modifying state", () => {
    const studio = editor()
    expect(studio.replace({ version: 2, basePreset: "nope", overrides: {} })).toBe(false)
    expect(studio.set(["motion", "speed"], "fast")).toBe(false)
    expect(studio.set(["icons", "foo"], 1)).toBe(false)
    expect(studio.set(["__proto__", "polluted"], true)).toBe(false)
    expect(studio.set(["tokens", "--ui-custom"], "url(https://example.test)")).toBe(false)
    expect(parseThemeStudioDraft(JSON.parse('{"preset":"soft","__proto__":{"x":1}}'))).toBeNull()
    expect(studio.theme.value).toEqual(initial)
    expect(studio.canUndo.value).toBe(false)
  })
})
