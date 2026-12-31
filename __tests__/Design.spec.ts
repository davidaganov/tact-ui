import { mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import { h, nextTick, reactive } from "vue"
import {
  colorScale,
  colorSteps,
  isUiThemeOptions,
  resolveUiTheme,
  TactAnimatedNumber,
  TactButton,
  TactProvider,
  TactTextarea,
  uiThemeCss,
  uiThemeTokens
} from "../src"

describe("imported theme configuration", () => {
  it("accepts an exported theme and rejects malformed nested options", () => {
    expect(isUiThemeOptions(JSON.parse(JSON.stringify(resolveUiTheme({ preset: "soft" }))))).toBe(
      true
    )
    for (const input of [
      null,
      [],
      { density: "typo" },
      { radius: 42 },
      { neutral: "" },
      { elevation: "high" },
      { typography: { bodyWeight: "400" } },
      { motion: { preset: "bounce" } },
      { colors: null },
      { darkColors: { brand: "red" } },
      { shape: { button: "huge" } }
    ]) {
      expect(isUiThemeOptions(input)).toBe(false)
    }
  })
})

describe("design controls", () => {
  it("quotes font names and leaves generic families alone", () => {
    const tokens: Record<string, string> = uiThemeTokens({
      typography: { display: "Exo 2", body: "system-ui" }
    })
    expect(tokens["--ui-font-display"]).toBe('"Exo 2", "Inter Variable", system-ui, sans-serif')
    expect(tokens["--ui-font-body"]).toBe('system-ui, "Inter Variable", system-ui, sans-serif')
    expect(uiThemeCss({ preset: "terminal" })).toContain(
      '--ui-font-display: "Space Grotesk Variable"'
    )
  })

  it("treats empty nested options as not set", () => {
    const empty = { scale: undefined, bodyWeight: Number.NaN, lineHeight: undefined }
    expect(
      uiThemeTokens({ preset: "soft", typography: empty, motion: { speed: undefined } })
    ).toEqual(uiThemeTokens({ preset: "soft" }))
  })

  it("keeps independent dimensions after export and resolution", () => {
    const theme = resolveUiTheme({
      preset: "studio",
      shape: { input: "sm", button: "pill" },
      motion: { preset: "instant" },
      typography: { preset: "editorial" },
      surface: { style: "glass", blur: 9 }
    })
    expect(resolveUiTheme(JSON.parse(JSON.stringify(theme)))).toEqual(theme)
    expect(uiThemeTokens(theme)).toMatchObject({
      "--ui-input-radius": "4px",
      "--ui-button-radius": "9999px",
      "--ui-dur": "0ms",
      "--ui-font-display": expect.stringContaining("Playfair"),
      "--ui-panel-filter": expect.stringContaining("9px")
    })
  })
  it("generates named and semantic scales and separates light from dark", () => {
    const hex = "#2345fe"
    const colors = colorScale(hex)
    expect(colors).toHaveLength(11)
    const css = uiThemeCss({ colors: { orchid: hex }, darkColors: { orchid: "#abcdef" } })
    expect(css).toContain("--ui-custom-orchid: light-dark(#2345fe,#abcdef)")
    for (const [i, step] of colorSteps.entries())
      expect(css).toContain("--ui-palette-orchid-" + step + ": light-dark(" + colors[i])
    expect(css).toContain("--ui-palette-neutral-950")
    expect(css).toContain("--ui-chart-1")
  })
  it("rejects CSS fragments in color and font inputs", () => {
    expect(
      uiThemeCss({
        colors: { "x;red": "#ffaa33", bad: ";color:red" },
        typography: { body: ";color:red" }
      })
    ).not.toContain(";color:red")
  })
  it("updates CSS in place when changing nested design options", async () => {
    const theme = reactive(resolveUiTheme({ preset: "soft" }))
    const wrapper = mount(() =>
      h(TactProvider, { ...theme }, () => h(TactButton, { color: "orchid" }))
    )
    theme.typography.preset = "editorial"
    theme.colors.orchid = "#114422"
    await nextTick()
    const scope = wrapper.get("[data-ui-scope]").attributes("style")
    expect(scope).toContain("Playfair")
    expect(scope).toContain("--ui-custom-orchid: #114422")
    expect(wrapper.get("button").attributes("style")).toContain("--ui-custom-orchid")
    wrapper.unmount()
  })
  it("merges field defaults and local ui parts", () => {
    const wrapper = mount(TactProvider, {
      props: { components: { Textarea: { rows: 6, ui: { label: "text-red-500" } } } },
      slots: { default: () => h(TactTextarea, { label: "Name", ui: { label: "text-green-500" } }) }
    })
    expect(wrapper.get("textarea").attributes("rows")).toBe("6")
    expect(wrapper.get("label").classes()).toContain("text-green-500")
    expect(wrapper.get("label").classes()).not.toContain("text-red-500")
    wrapper.unmount()
  })
  it("formats numbers without animation when duration is zero", async () => {
    const wrapper = mount(TactAnimatedNumber, { props: { value: 0, duration: 0, locale: "en-US" } })
    await wrapper.setProps({ value: 1300 })
    expect(wrapper.get('[aria-hidden="true"]').text()).toBe("1,300")
    expect(wrapper.get(".sr-only").text()).toBe("1,300")
    wrapper.unmount()
  })

  it("animates numbers without inventing decimals", async () => {
    const frames: FrameRequestCallback[] = []
    vi.spyOn(performance, "now").mockReturnValue(0)
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
      frames.push(callback)
    )
    const runFrame = async (time: number) => {
      frames.pop()!(time)
      await nextTick()
    }
    const wrapper = mount(TactAnimatedNumber, {
      props: { value: 0, duration: 1000, locale: "en-US" }
    })
    frames.length = 0

    await wrapper.setProps({ value: 1234 })
    await runFrame(300)
    expect(wrapper.get('[aria-hidden="true"]').text()).toMatch(/^\d+$/)
    await runFrame(1000)
    expect(wrapper.get('[aria-hidden="true"]').text()).toBe("1,234")
    expect(wrapper.get(".sr-only").text()).toBe("1,234")

    await wrapper.setProps({ value: 1250.5 })
    await runFrame(300)
    expect(wrapper.get('[aria-hidden="true"]').text()).toMatch(/^1,2\d\d(\.\d)?$/)
    wrapper.unmount()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
})
