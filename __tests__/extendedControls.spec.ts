import { mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import {
  createToast,
  TactAutocomplete,
  TactColorSwatchPicker,
  TactDateRangeField,
  TactPinInput,
  TactTimeRangeField,
  TactToolbar
} from "../src"

describe("extended controls", () => {
  it("keeps an autocomplete draft until committed", async () => {
    const wrapper = mount(TactAutocomplete, { props: { label: "City", suggestions: ["Paris"] } })
    const input = wrapper.get("input")
    input.element.value = "Custom"
    await input.trigger("input")
    expect(wrapper.emitted("update:modelValue")).toBeUndefined()
    await wrapper.get("input").trigger("keydown", { key: "Enter" })
    expect(wrapper.emitted("update:modelValue")).toEqual([["Custom"]])
  })
  it("reports a reversed date range and allows explicit overnight times", async () => {
    const props = { label: "Range", startLabel: "Start", endLabel: "End", orderError: "Reversed" }
    const dates = mount(TactDateRangeField, {
      props: { ...props, modelValue: { start: "2027-01-01", end: "2026-12-31" } }
    })
    expect(dates.get('[role="alert"]').text()).toBe("Reversed")
    const times = mount(TactTimeRangeField, {
      props: { ...props, modelValue: { start: "22:00", end: "03:00" } }
    })
    expect(times.get('[role="alert"]').text()).toBe("Reversed")
    await times.setProps({ allowOvernight: true })
    expect(times.find('[role="alert"]').exists()).toBe(false)
  })
  it("accepts alphanumeric codes while retaining numeric defaults", () => {
    const alpha = mount(TactPinInput, { props: { modelValue: "A42", alphanumeric: true } })
    expect(alpha.get("input").element.value).toBe("A")
    const numeric = mount(TactPinInput, { props: { modelValue: "A42" } })
    expect(numeric.get("input").element.value).toBe("4")
  })
  it("names swatches and toolbar commands", () => {
    const colors = mount(TactColorSwatchPicker, {
      props: { label: "Palette", options: [{ value: "#123456", label: "Blue" }] }
    })
    expect(colors.find('[aria-label="Blue"]').exists()).toBe(true)
    const toolbar = mount(TactToolbar, {
      props: { label: "Formatting", items: [{ value: "bold", label: "Bold" }] }
    })
    expect(toolbar.get('[role="toolbar"]').attributes("aria-label")).toBe("Formatting")
  })
  it("preserves the remaining toast timeout across a pause", () => {
    vi.useFakeTimers()
    try {
      const store = createToast()
      const id = store.success("Saved", { timeout: 1000 })
      vi.advanceTimersByTime(400)
      store.pause(id)
      vi.advanceTimersByTime(5000)
      expect(store.exists(id)).toBe(true)
      store.resume(id)
      vi.advanceTimersByTime(599)
      expect(store.exists(id)).toBe(true)
      vi.advanceTimersByTime(1)
      expect(store.exists(id)).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })
})
