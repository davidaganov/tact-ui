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
import { hues } from "../src/lib/theme"

const splitTopLevel = (text: string): string[] => {
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === "(") depth++
    else if (ch === ")") depth--
    else if (ch === "," && depth === 0) {
      parts.push(text.slice(start, i).trim())
      start = i + 1
    }
  }
  parts.push(text.slice(start).trim())
  return parts
}

/** The color of a token, for the CSS functions that the theme uses. */
const colorOf = (value: string, tokens: Record<string, string>, isDark: boolean): number[] => {
  const [, name, inner] = /^([\w-]+)\((.+)\)$/.exec(value) ?? []
  if (!name || !inner) {
    const hex = { white: "#ffffff", black: "#000000" }[value] ?? value
    return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))
  }
  if (name === "var") return colorOf(tokens[inner]!, tokens, isDark)
  const parts = splitTopLevel(inner)
  if (name === "light-dark") return colorOf(parts[isDark ? 1 : 0]!, tokens, isDark)
  const [, first, percent] = /^(.+) ([\d.]+)%$/.exec(parts[1]!)!
  const end = colorOf(parts[2]!, tokens, isDark)
  return colorOf(first!, tokens, isDark).map(
    (channel, i) => end[i]! + (channel - end[i]!) * (Number(percent) / 100)
  )
}
const hexOf = (...args: Parameters<typeof colorOf>) =>
  "#" +
  colorOf(...args)
    .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
    .join("")

describe("theme presets", () => {
  it("resolves each preset with independent overrides", () => {
    expect(Object.keys(uiPresets)).toHaveLength(11)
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
  it.each(Object.keys(uiPresets) as UiPreset[])("%s keeps gray text readable", (preset) => {
    for (const neutral of Object.keys(hues) as (keyof typeof hues)[]) {
      const tokens = uiThemeTokens({ preset, neutral })
      for (const isDark of [false, true]) {
        for (const text of ["fg-500", "fg-700"]) {
          for (const surface of ["bg", "surface", "surface-50", "surface-100", "surface-200"]) {
            const [color, background] = [text, surface].map((token) =>
              hexOf(`var(--ui-${token})`, tokens, isDark)
            ) as [string, string]
            expect(
              contrastRatio(color, background),
              `${text} on ${surface}, ${neutral}, ${isDark ? "dark" : "light"}`
            ).toBeGreaterThanOrEqual(4.5)
          }
        }
      }
    }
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
