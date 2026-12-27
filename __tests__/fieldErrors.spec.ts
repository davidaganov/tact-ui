import { mount } from "@vue/test-utils"
import { afterEach, describe, expect, it } from "vitest"
import { type Component, defineComponent, h, nextTick, ref } from "vue"
import {
  TactDatePicker,
  TactFormField,
  TactInput,
  TactPhoneInput,
  TactSelect,
  TactTextarea,
  TactTimePicker
} from "../src"

const options = [{ value: "a", label: "A" }]

afterEach(() => {
  document.body.innerHTML = ""
})

describe("field errors", () => {
  it.each([
    ["TactInput", TactInput, "input"],
    ["TactTextarea", TactTextarea, "textarea"]
  ] as const)("%s keeps the focused element when an error appears", async (_name, field, tag) => {
    const error = ref<string>()
    const wrapper = mount(
      defineComponent({
        setup: () => ({ field, error }),
        template: `<component :is="field" model-value="abc" :error="error" />`
      }),
      { attachTo: document.body }
    )
    const element = wrapper.get<HTMLElement>(tag).element
    element.focus()

    error.value = "Too short"
    await nextTick()
    expect(wrapper.text()).toContain("Too short")
    expect(wrapper.get(tag).element).toBe(element)
    expect(document.activeElement).toBe(element)

    error.value = undefined
    await nextTick()
    expect(wrapper.text()).not.toContain("Too short")
    expect(document.activeElement).toBe(element)
    wrapper.unmount()
  })

  it("renders a bare control when neither a label nor an error is passed", () => {
    expect(mount(TactInput, { props: { modelValue: "" } }).element.tagName).toBe("INPUT")
    expect(mount(TactTextarea, { props: { modelValue: "" } }).element.tagName).toBe("TEXTAREA")
  })

  it.each<[string, Component, Record<string, unknown>, string]>([
    ["TactInput", TactInput, { error: "Required" }, "input"],
    ["TactTextarea", TactTextarea, { error: "Required" }, "textarea"],
    ["TactSelect", TactSelect, { options, error: "Required" }, '[role="combobox"]'],
    ["TactDatePicker", TactDatePicker, { error: "Required" }, '[role="spinbutton"]'],
    ["TactTimePicker", TactTimePicker, { error: "Required" }, '[role="spinbutton"]'],
    [
      "TactPhoneInput",
      TactPhoneInput,
      { options: [], numberError: "Required" },
      'input[type="tel"]'
    ]
  ])("%s announces its error", (_name, field, props, control) => {
    const wrapper = mount(field, { props, attachTo: document.body })
    const element = wrapper.get(control)
    const message = document.getElementById(element.attributes("aria-describedby") ?? "")

    expect(element.attributes("aria-invalid")).toBe("true")
    expect(message?.textContent?.trim()).toBe("Required")
    wrapper.unmount()
  })

  it("adds the error to an existing description", () => {
    const wrapper = mount(TactInput, {
      props: { id: "email", error: "Required" },
      attrs: { "aria-describedby": "email-hint" }
    })
    expect(wrapper.get("input").attributes("aria-describedby")).toBe("email-hint email-error")
  })

  it.each<[string, Component, Record<string, unknown>, string]>([
    ["TactInput", TactInput, {}, "input"],
    ["TactTextarea", TactTextarea, {}, "textarea"],
    ["TactSelect", TactSelect, { options }, '[role="combobox"]'],
    ["TactDatePicker", TactDatePicker, {}, '[role="spinbutton"]']
  ])("TactFormField links its text to %s", async (_name, field, props, control) => {
    const wrapper = mount(TactFormField, {
      props: { label: "Name", hint: "As in the passport" },
      slots: { default: () => h(field, props) },
      attachTo: document.body
    })
    const element = wrapper.get(control)
    const getDescription = () =>
      document.getElementById(element.attributes("aria-describedby") ?? "")?.textContent?.trim()
    expect(getDescription()).toBe("As in the passport")
    expect(element.attributes("aria-invalid")).toBeUndefined()

    await wrapper.setProps({ error: "Required" })
    expect(getDescription()).toBe("Required")
    expect(element.attributes("aria-invalid")).toBe("true")
    wrapper.unmount()
  })

  it("TactFormField gives its text to a native control through the slot", () => {
    const wrapper = mount(TactFormField, {
      props: { error: "Required" },
      slots: {
        default: ({ describedBy, invalid }) =>
          h("input", { "aria-describedby": describedBy, "aria-invalid": invalid }),
        error: () => h("strong", "Enter a name")
      }
    })
    const input = wrapper.get("input")
    expect(input.attributes("aria-invalid")).toBe("true")
    expect(wrapper.get(`[id="${input.attributes("aria-describedby")}"]`).text()).toBe(
      "Enter a name"
    )
  })

  it("keeps the own error of a field next to that of its TactFormField", () => {
    const wrapper = mount(TactFormField, {
      props: { error: "Check the address" },
      slots: { default: () => h(TactInput, { id: "email", error: "Required" }) }
    })
    const ids = wrapper.get("input").attributes("aria-describedby")?.split(" ") ?? []
    expect(ids.map((id) => wrapper.get(`[id="${id}"]`).text())).toEqual([
      "Check the address",
      "Required"
    ])
  })

  it("TactFormField shows its tooltip from the keyboard", () => {
    const wrapper = mount(TactFormField, { props: { label: "Name", tooltip: "Visible to all" } })
    expect(wrapper.get("button").attributes()).toMatchObject({
      type: "button",
      "aria-label": "Visible to all"
    })
  })

  it("does not mark valid fields", () => {
    const wrapper = mount(TactInput, { props: { label: "Email", error: "" } })
    expect(wrapper.get("input").attributes("aria-invalid")).toBeUndefined()
    expect(wrapper.get("input").attributes("aria-describedby")).toBeUndefined()
  })
})
