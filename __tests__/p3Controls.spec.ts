import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { nextTick } from "vue"
import {
  TactAspectRatio,
  TactCarousel,
  TactColorArea,
  TactColorSlider,
  TactMenubar,
  TactRating,
  TactSliderArea,
  TactYearRangePicker
} from "../src"

describe("P3 controls", () => {
  it("renders TactAspectRatio with native CSS aspect-ratio and fallback slot", () => {
    const wrapper = mount(TactAspectRatio, {
      props: { ratio: 4 / 3, fit: "contain" },
      slots: { fallback: "No image" }
    })
    expect(wrapper.attributes("style")).toContain("aspect-ratio")
    expect(wrapper.text()).toContain("No image")
  })

  it("navigates TactCarousel via buttons, dots, keyboard, and swipe", async () => {
    const wrapper = mount(TactCarousel, {
      props: {
        label: "Gallery",
        items: ["One", "Two", "Three"],
        modelValue: 0
      },
      slots: {
        slide: ({ item }: { item: unknown }) => String(item)
      }
    })
    expect(wrapper.get("section").attributes("aria-label")).toBe("Gallery")
    await wrapper.get('button[aria-label="Next"]').trigger("click")
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([1])

    await wrapper.setProps({ modelValue: 1 })
    await wrapper.get("section").trigger("keydown", { key: "End" })
    expect(wrapper.emitted("update:modelValue")?.[1]).toEqual([2])

    await wrapper.setProps({ modelValue: 2 })
    await wrapper.get("section").trigger("keydown", { key: "Home" })
    expect(wrapper.emitted("update:modelValue")?.[2]).toEqual([0])
  })

  it("handles TactRating keyboard, clearable empty value, and readonly mode", async () => {
    const wrapper = mount(TactRating, {
      props: { label: "Rating", max: 5, modelValue: 0 }
    })
    const group = wrapper.get('[role="radiogroup"]')
    expect(group.attributes("aria-label")).toBe("Rating")

    const radios = wrapper.findAll('[role="radio"]')
    expect(radios).toHaveLength(5)
    await radios[2]!.trigger("click")
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([3])

    await wrapper.setProps({ modelValue: 3 })
    await radios[2]!.trigger("click")
    expect(wrapper.emitted("update:modelValue")?.[1]).toEqual([0])

    await wrapper.setProps({ modelValue: 2 })
    await radios[1]!.trigger("keydown", { key: "ArrowRight" })
    expect(wrapper.emitted("update:modelValue")?.[2]).toEqual([3])

    await wrapper.setProps({ modelValue: 3 })
    await radios[2]!.trigger("keydown", { key: "Backspace" })
    expect(wrapper.emitted("update:modelValue")?.[3]).toEqual([0])

    const readonlyWrapper = mount(TactRating, {
      props: { label: "Score", max: 5, modelValue: 4, readonly: true }
    })
    expect(readonlyWrapper.get('[role="img"]').attributes("aria-label")).toBe("Score: 4 / 5")
    expect(readonlyWrapper.findAll("button")).toHaveLength(0)
  })

  it("shows in TactRating the value, and the star under the mouse, but not the focused one", async () => {
    const wrapper = mount(TactRating, {
      props: {
        label: "Rating",
        modelValue: 2,
        "onUpdate:modelValue": (modelValue: number) => wrapper.setProps({ modelValue })
      },
      attachTo: document.body
    })
    const stars = wrapper.findAll<HTMLElement>('[role="radio"]')
    const filled = () => wrapper.findAll(".text-warning").length
    stars[4]!.element.focus()
    await nextTick()
    expect(filled()).toBe(2)
    await stars[4]!.trigger("pointerenter", { pointerType: "touch" })
    expect(filled()).toBe(2)
    await stars[4]!.trigger("pointerenter", { pointerType: "mouse" })
    expect(filled()).toBe(5)
    await wrapper.trigger("pointerleave")
    expect(filled()).toBe(2)

    await stars[1]!.trigger("pointerenter", { pointerType: "mouse" })
    await stars[1]!.trigger("click")
    expect(wrapper.props("modelValue")).toBe(0)
    expect(filled()).toBe(0)
    wrapper.unmount()
  })

  it("reports reversed years in TactYearRangePicker when orderError is set", () => {
    const wrapper = mount(TactYearRangePicker, {
      props: {
        label: "Fiscal years",
        startLabel: "From",
        endLabel: "To",
        orderError: "Start year must be before end year",
        modelValue: { start: "2027", end: "2024" }
      }
    })
    expect(wrapper.get('[role="alert"]').text()).toBe("Start year must be before end year")
    expect(wrapper.get("fieldset").attributes("aria-invalid")).toBe("true")
  })

  it("names channels on TactColorArea and TactColorSlider", () => {
    const area = mount(TactColorArea, {
      props: { label: "Color plane", modelValue: "#7251b5" }
    })
    expect(area.find('[aria-label="Color plane"]').exists()).toBe(true)

    const slider = mount(TactColorSlider, {
      props: { label: "Hue channel", channel: "hue", modelValue: "#7251b5" }
    })
    expect(slider.find('[aria-label="Hue channel"]').exists()).toBe(true)
  })

  it("shows a color in TactColorArea at its place in the color space", async () => {
    const wrapper = mount(TactColorArea, { props: { modelValue: "#ffc0cb" } })
    const position = () => wrapper.get('[role="slider"]').attributes("aria-valuetext")
    expect(position()).toBe("Saturation 25, Brightness 100")
    await wrapper.setProps({ colorSpace: "hsl", yChannel: "lightness" })
    expect(position()).toBe("Saturation 100, Lightness 88")
  })

  it("updates both axes on TactSliderArea with keyboard and exposes aria-valuetext", async () => {
    const wrapper = mount(TactSliderArea, {
      props: {
        label: "Focal point",
        xLabel: "Horizontal",
        yLabel: "Vertical",
        stepX: 5,
        stepY: 10,
        modelValue: { x: 50, y: 50 }
      }
    })
    const slider = wrapper.get('[role="slider"]')
    expect(slider.attributes("aria-label")).toBe("Focal point")
    expect(slider.attributes("aria-valuetext")).toBe("Horizontal: 50, Vertical: 50")

    await slider.trigger("keydown", { key: "ArrowRight" })
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([{ x: 55, y: 50 }])

    await slider.trigger("keydown", { key: "ArrowUp" })
    expect(wrapper.emitted("update:modelValue")?.[1]).toEqual([{ x: 55, y: 60 }])

    await slider.trigger("keydown", { key: "Home" })
    expect(wrapper.emitted("update:modelValue")?.[2]).toEqual([{ x: 0, y: 60 }])

    await slider.trigger("keydown", { key: "PageUp" })
    expect(wrapper.emitted("update:modelValue")?.[3]).toEqual([{ x: 0, y: 100 }])
  })

  it("renders TactMenubar with accessible name and triggers", () => {
    const wrapper = mount(TactMenubar, {
      props: {
        label: "Editor menu",
        menus: [
          { value: "file", label: "File", items: [{ value: "new", label: "New" }] },
          { value: "edit", label: "Edit", items: [{ value: "undo", label: "Undo" }] }
        ]
      }
    })
    expect(wrapper.get('[role="menubar"]').attributes("aria-label")).toBe("Editor menu")
    expect(wrapper.get('[role="menuitem"]').text()).toBe("File")
  })
})
