import { mount } from "@vue/test-utils"
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { h, nextTick } from "vue"
import { DialogTitle } from "reka-ui"
import {
  accentForeground,
  contrastRatio,
  resolveUiTheme,
  TactButton,
  TactDialog,
  TactProvider,
  type UiPreset,
  uiPresets,
  uiThemeCss,
  uiThemeTokens
} from "../src"

describe("theme presets", () => {
  it("resolves each preset with independent overrides", () => {
    expect(Object.keys(uiPresets)).toHaveLength(12)
    for (const preset of Object.values(uiPresets)) {
      expect(contrastRatio(preset.accent, accentForeground(preset.accent))).toBeGreaterThanOrEqual(
        4.5
      )
    }
    expect(resolveUiTheme({ preset: "terminal", density: "comfortable" })).toMatchObject({
      ...uiPresets.terminal,
      preset: "terminal",
      density: "comfortable"
    })
    const nativeTokens = uiThemeTokens(resolveUiTheme({ preset: "native" }))
    expect(nativeTokens["--ui-radius-control"]).toBe("9999px")
    expect(nativeTokens["--ui-radius-field"]).toBe("18px")
    expect(nativeTokens["--ui-field-bg"]).toBe("var(--ui-surface-100)")
    expect(contrastRatio("#ffffff", "#000000")).toBe(21)
    expect(accentForeground("#fefefe")).toBe("#000000")
  })
  // These two are written by hand, `pnpm build:ai` does not update them
  it.each(["README.md", "skills/tact-ui/SKILL.md"])("%s names every preset", (file) => {
    const list = /presets \(([^)]+)\)/.exec(readFileSync(file, "utf8"))?.[1] ?? ""
    expect(list.match(/\w+/g)?.sort()).toEqual(Object.keys(uiPresets).sort())
  })
  it("uses the default preset instead of an unknown one", () => {
    // For example a saved theme from before the preset was removed
    const preset = "sharp" as UiPreset
    expect(resolveUiTheme({ preset })).toEqual(resolveUiTheme())
    expect(resolveUiTheme({ preset, density: "compact" }).density).toBe("compact")

    const wrapper = mount(TactProvider, { props: { preset }, slots: { default: "Content" } })
    expect(wrapper.text()).toBe("Content")
  })
  it("exports the runtime values and rejects invalid accent strings", () => {
    const theme = resolveUiTheme({
      preset: "glass",
      accent: "red; color: blue",
      radius: "full",
      elevation: "flat"
    })
    expect(theme.accent).toBe(uiPresets.glass.accent)
    const css = uiThemeCss(theme)
    for (const [name, value] of Object.entries(uiThemeTokens(theme)))
      expect(css).toContain(name + ": " + value + ";")
    expect(css).toContain("--ui-radius-control: 9999px;")
    expect(css).toContain("--ui-shadow-2: 0 0 0 transparent;")
  })
  it("keeps nested density local and updates inherited accent in teleports", async () => {
    const wrapper = mount(TactProvider, {
      attachTo: document.body,
      props: { preset: "soft", scheme: "dark" },
      slots: {
        default: () =>
          h(TactProvider, { density: "compact" }, () => [
            h(TactButton),
            h(TactDialog, { modelValue: true, testId: "theme-dialog" }, () =>
              h(DialogTitle, () => "Theme test")
            )
          ])
      }
    })
    try {
      await nextTick()
      await nextTick()
      const scopes = wrapper.findAll<HTMLElement>("[data-ui-scope]")
      expect(scopes[0]?.element.style.getPropertyValue("--ui-input-height-md")).toBe("48px")
      expect(scopes[1]?.element.style.getPropertyValue("--ui-input-height-md")).toBe("32px")
      const portal = document
        .querySelector('[data-testid="theme-dialog"]')
        ?.closest<HTMLElement>("[data-ui-scope]")
      expect(portal?.dataset.theme).toBe("dark")
      expect(portal?.style.getPropertyValue("--ui-input-height-md")).toBe("32px")
      await wrapper.setProps({ accent: "#aabbcc" })
      expect(portal?.style.getPropertyValue("--ui-primary")).toBe("#aabbcc")
    } finally {
      wrapper.unmount()
    }
    expect(document.querySelector('[data-testid="theme-dialog"]')).toBeNull()
  })
})
