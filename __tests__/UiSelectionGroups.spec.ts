import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { TactPillGroup, TactTabStrip } from "../src"

afterEach(() => {
  vi.restoreAllMocks()
})

describe("TactTabStrip", () => {
  const options = [
    { value: "first", label: "First" },
    { value: "second", label: "Second" }
  ]

  it("marks selected tab and emits update:modelValue on click", async () => {
    const wrapper = mount(TactTabStrip, {
      props: { modelValue: "first", options, fullWidth: true, rounded: "sm" }
    })

    const tabs = wrapper.findAll('[role="tab"]')
    expect(tabs[0]?.attributes("aria-selected")).toBe("true")
    expect(wrapper.find('[role="tablist"]').classes()).toContain("w-full")
    expect(wrapper.find('[role="tablist"]').classes()).toContain("rounded-sm")

    await tabs[1]?.trigger("click")
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["second"])
  })

  it("moves the highlight from the tab to the pill once the tabs are measured", async () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(80)
    const wrapper = mount(TactTabStrip, { props: { modelValue: "first", options } })
    const highlighted = () => wrapper.findAll(".bg-primary").map(({ element }) => element.tagName)
    expect(highlighted()).toEqual(["BUTTON"])

    await flushPromises()
    expect(highlighted()).toEqual(["SPAN"])
    expect(wrapper.get("span.bg-primary").attributes("style")).toContain("width: 80px")
  })
})

describe("TactPillGroup", () => {
  const options = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta" },
    { value: "c", label: "Gamma" }
  ]

  it("emits update:modelValue in single-select mode and skips disabled options", async () => {
    const wrapper = mount(TactPillGroup, {
      props: { modelValue: "a", options, disabledValues: ["c"] }
    })

    const buttons = wrapper.findAll("button")
    expect(buttons[0]?.attributes("aria-pressed")).toBe("true")

    await buttons[2]?.trigger("click")
    expect(wrapper.emitted("update:modelValue")).toBeUndefined()

    await buttons[1]?.trigger("click")
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["b"])
  })

  it("emits toggle in multi-select mode", async () => {
    const wrapper = mount(TactPillGroup, {
      props: { options, selectedValues: ["a"] }
    })

    await wrapper.findAll("button")[1]?.trigger("click")
    expect(wrapper.emitted("toggle")?.[0]).toEqual(["b"])
  })
})
