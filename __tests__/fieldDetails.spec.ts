import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { type Component, h } from "vue"
import {
  TactCheckbox,
  TactColorPicker,
  TactFormField,
  TactInput,
  TactMultiSelectPopover,
  TactRadioGroup,
  TactSearchField,
  TactSelect,
  TactSwitch,
  TactTextarea,
  TactTimePicker
} from "../src"

const options = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" }
]

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ""
})

describe("Details of the fields", () => {
  it("gives a select a name, but not when the app has its own label", () => {
    const nameOf = (props = {}) =>
      mount(TactSelect, { props: { options, modelValue: "a", ...props } })
        .get('[role="combobox"]')
        .attributes("aria-label")
    expect(nameOf()).toBe("Select")
    expect(nameOf({ placeholder: "Country" })).toBe("Country")
    expect(nameOf({ "aria-label": "Sort by" })).toBe("Sort by")
    expect(nameOf({ id: "country" })).toBeUndefined()
    expect(nameOf({ label: "Country" })).toBeUndefined()
  })

  it("keeps the name that the app gives to a group of radio buttons", () => {
    const nameOf = (attrs: Record<string, string>) =>
      mount(TactRadioGroup, { attrs }).attributes("aria-label")
    expect(nameOf({ "aria-label": "Size" })).toBe("Size")
    expect(nameOf({ label: "Color" })).toBe("Color")
  })

  it("names the color picker with its label and its value", () => {
    const wrapper = mount(TactColorPicker, { props: { label: "Brand", modelValue: "#ff0000" } })
    const button = wrapper.get("button")
    const ids = button.attributes("aria-labelledby")!.split(" ")
    expect(wrapper.get(`#${ids[0]}`).text()).toBe("Brand")
    expect(ids[1]).toBe(button.attributes("id"))
  })

  it("names a checkbox and a switch after the field and after their own text", () => {
    const namesOf = (control: Component, text?: string, label?: string) => {
      const wrapper = mount(TactFormField, {
        props: { label },
        slots: { default: () => h(control, { label: text }) }
      })
      const ids = wrapper.get('[role="checkbox"], [role="switch"]').attributes("aria-labelledby")
      return ids?.split(" ").map((id) => wrapper.get(`#${id}`).text())
    }
    for (const control of [TactCheckbox, TactSwitch]) {
      expect(namesOf(control, "I agree", "Terms")).toEqual(["Terms", "I agree"])
      // A `<label>` is enough for these
      expect(namesOf(control, "I agree")).toBeUndefined()
      expect(namesOf(control, undefined, "Terms")).toBeUndefined()
    }
  })

  it("does not clear a field that can only be read", () => {
    const hasClear = (attrs = {}) =>
      mount(TactInput, { props: { modelValue: "x", clearable: true }, attrs })
        .find('button[aria-label="Clear"]')
        .exists()
    expect(hasClear()).toBe(true)
    expect(hasClear({ readonly: "" })).toBe(false)
    expect(hasClear({ readonly: false })).toBe(true)
  })

  it("keeps the focus in the search after clearing it", async () => {
    const wrapper = mount(TactSearchField, {
      props: { modelValue: "abc" },
      attachTo: document.body
    })
    await wrapper.get('button[aria-label="Clear"]').trigger("click")
    expect(document.activeElement).toBe(wrapper.get("input").element)
  })

  it("adds the borders to the height of a growing text", () => {
    vi.spyOn(HTMLTextAreaElement.prototype, "scrollHeight", "get").mockReturnValue(100)
    const wrapper = mount(TactTextarea, {
      props: { modelValue: "text", autoResize: true },
      attrs: { style: "border: 1px solid" },
      attachTo: document.body
    })
    expect(wrapper.get("textarea").element.style.height).toBe("102px")
  })

  it("says when a search in the list finds nothing and forgets it on closing", async () => {
    const wrapper = mount(TactMultiSelectPopover, {
      props: { options, searchable: true, open: true },
      attachTo: document.body
    })
    await flushPromises()
    const search = () => document.querySelector<HTMLInputElement>('input[placeholder="Search"]')!
    search().value = "zzz"
    search().dispatchEvent(new Event("input"))
    await flushPromises()
    expect(document.body.textContent).toContain("No results")

    await wrapper.setProps({ open: false })
    await flushPromises()
    await wrapper.setProps({ open: true })
    await flushPromises()
    expect(search().value).toBe("")
    await wrapper.setProps({ disabled: true })
    expect(wrapper.get("button").attributes("disabled")).toBeDefined()
    wrapper.unmount()
  })

  it("tells the hours from the minutes and which one is chosen", async () => {
    const wrapper = mount(TactTimePicker, {
      props: { modelValue: "09:30", open: true },
      attachTo: document.body
    })
    await flushPromises()
    const pressed = (name: string) =>
      Array.from(
        document.querySelectorAll(`[role="group"][aria-label="${name}"] [aria-pressed="true"]`),
        (button) => button.textContent!.trim()
      )
    expect([pressed("hour"), pressed("minute")]).toEqual([["09"], ["30"]])
    wrapper.unmount()
  })
})
