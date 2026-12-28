import { flushPromises, mount } from "@vue/test-utils"
import axe from "axe-core"
import { describe, expect, it } from "vitest"
import { type Component, defineComponent, h, ref } from "vue"
import {
  TactAutocomplete,
  TactCalendar,
  TactCheckbox,
  TactCheckboxGroup,
  TactColorField,
  TactColorPicker,
  TactColorSwatchPicker,
  TactDateField,
  TactDatePicker,
  TactDateRangeField,
  TactDateRangePicker,
  TactEditable,
  TactForm,
  TactFormField,
  TactInput,
  TactListbox,
  TactMonthPicker,
  TactMonthRangePicker,
  TactMultiSelectPopover,
  TactNumberField,
  TactPhoneInput,
  TactPillGroup,
  TactPinInput,
  TactRadioGroup,
  TactRadioOption,
  TactRange,
  TactRating,
  TactSearchSelect,
  TactSelect,
  TactSwitch,
  TactTagGroup,
  TactTagsInput,
  TactTextarea,
  TactTimeField,
  TactTimePicker,
  TactTimeRangeField,
  TactTree,
  TactYearRangePicker
} from "../src"

const options = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" }
]
const codes = [{ value: "lv", display: "+371 Latvia" }]

// The component, its props, an empty and a filled value. An object sets several models.
const controls: Record<string, [Component, Record<string, unknown>, unknown, unknown]> = {
  TactInput: [TactInput, {}, "", "text"],
  TactTextarea: [TactTextarea, {}, "", "text"],
  TactSelect: [TactSelect, { options, label: "x" }, "", "a"],
  TactSearchSelect: [TactSearchSelect, { options, label: "x" }, "", "a"],
  TactAutocomplete: [TactAutocomplete, { label: "x", suggestions: ["a"] }, "", "a"],
  TactMonthPicker: [TactMonthPicker, { label: "x" }, "", "2026-02"],
  TactCheckbox: [TactCheckbox, { label: "x" }, false, true],
  TactCheckboxGroup: [TactCheckboxGroup, { options }, [], ["a"]],
  TactSwitch: [TactSwitch, { label: "x" }, false, true],
  TactRadioGroup: [TactRadioGroup, { label: "x" }, null, "a"],
  TactPillGroup: [TactPillGroup, { options }, "", "a"],
  TactRating: [TactRating, { label: "x" }, 0, 4],
  TactTagsInput: [TactTagsInput, {}, [], ["a"]],
  TactTagGroup: [TactTagGroup, { label: "x" }, [], ["a"]],
  TactListbox: [TactListbox, { options, label: "x" }, undefined, "a"],
  TactTree: [TactTree, { items: options, label: "x" }, "", "a"],
  TactColorSwatchPicker: [
    TactColorSwatchPicker,
    { options: [{ value: "#ff0000", label: "Red" }], label: "x" },
    "",
    "#ff0000"
  ],
  TactColorField: [TactColorField, {}, "", "#ff0000"],
  TactColorPicker: [TactColorPicker, {}, "", "#ff0000"],
  TactNumberField: [TactNumberField, {}, null, 0],
  TactMultiSelectPopover: [TactMultiSelectPopover, { options }, [], ["a"]],
  TactEditable: [TactEditable, { label: "x" }, "", "text"],
  TactPinInput: [TactPinInput, { length: 4 }, "12", "1234"],
  TactDatePicker: [TactDatePicker, { label: "x" }, "", "2026-01-05"],
  TactDateField: [TactDateField, { label: "x" }, "", "2026-01-05"],
  TactCalendar: [TactCalendar, {}, "", "2026-01-05"],
  TactTimePicker: [TactTimePicker, { label: "x" }, "", "10:00"],
  TactTimeField: [TactTimeField, { label: "x" }, "", "10:00"],
  TactDateRangeField: [
    TactDateRangeField,
    { label: "x", startLabel: "a", endLabel: "b", orderError: "c" },
    { modelValue: { start: "2026-01-05", end: "" } },
    { modelValue: { start: "2026-01-05", end: "2026-01-06" } }
  ],
  TactTimeRangeField: [
    TactTimeRangeField,
    { label: "x", startLabel: "a", endLabel: "b", orderError: "c" },
    { modelValue: { start: "10:00", end: "" } },
    { modelValue: { start: "10:00", end: "11:00" } }
  ],
  TactYearRangePicker: [
    TactYearRangePicker,
    { label: "x" },
    { modelValue: { start: "2026", end: "" } },
    { modelValue: { start: "2026", end: "2027" } }
  ],
  TactMonthRangePicker: [
    TactMonthRangePicker,
    {},
    { period: { start: "2026-01", end: "" } },
    { period: { start: "2026-01", end: "2026-02" } }
  ],
  TactDateRangePicker: [
    TactDateRangePicker,
    {},
    { from: "", to: "" },
    { from: "2026-01-05", to: "2026-01-06" }
  ],
  TactPhoneInput: [
    TactPhoneInput,
    { options: codes },
    { code: codes[0], number: "" },
    { code: codes[0], number: "20000000" }
  ]
}

const toModels = (value: unknown) =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : { modelValue: value }

const mountField = (
  component: Component,
  props: Record<string, unknown>,
  field: Record<string, unknown> = {}
) =>
  mount(TactForm, {
    attachTo: document.body,
    slots: {
      default: () =>
        h(TactFormField, { name: "field", label: "Field", required: true, ...field }, () =>
          h(component, props, component === TactRadioGroup ? radios : undefined)
        )
    }
  })
const radios = () =>
  options.map((option) => h(TactRadioOption, { value: option.value }, () => option.label))

const submit = async (form: ReturnType<typeof mountField>) => {
  await form.trigger("submit")
  await flushPromises()
}

describe("Controls in a form", () => {
  it.each(Object.entries(controls))("a required %s has to be filled", async (_, control) => {
    const [component, props, empty, filled] = control
    const refused = mountField(component, { ...props, ...toModels(empty) })
    await submit(refused)
    expect(refused.emitted("submit")).toBeUndefined()
    expect(refused.get('[role="alert"]').text()).toBe("Required")
    expect(refused.find('[aria-invalid="true"]').exists() || component === TactCalendar).toBe(true)
    expect(refused.element.contains(document.activeElement)).toBe(true)
    const { violations } = await axe.run(refused.element, {
      runOnly: ["aria-allowed-attr", "aria-valid-attr-value", "duplicate-id-aria"]
    })
    expect(violations.map(({ nodes }) => nodes.map(({ html }) => html))).toEqual([])
    refused.unmount()

    const accepted = mountField(component, { ...props, ...toModels(filled) })
    await submit(accepted)
    expect(accepted.emitted("submit")).toHaveLength(1)
    accepted.unmount()
  })

  it("submits the ends of a range and the parts of a phone number", async () => {
    const dates = mountField(TactDateRangePicker, { from: "2026-01-05", to: "2026-01-06" })
    await submit(dates)
    expect(dates.emitted("submit")![0]![0]).toEqual({
      field: { from: "2026-01-05", to: "2026-01-06" }
    })
    const phone = mountField(TactPhoneInput, { options: codes, code: codes[0], number: "20000000" })
    await submit(phone)
    expect(phone.emitted("submit")![0]![0]).toEqual({
      field: { code: codes[0], number: "20000000" }
    })
  })

  it("returns every control to where it started", async () => {
    const value = ref(2)
    const wrapper = mount(
      defineComponent({
        components: { TactForm, TactFormField, TactRange },
        setup: () => ({ value }),
        template:
          '<TactForm><TactFormField><TactRange v-model="value" :min="0" :max="9" mode="single" label="x" /></TactFormField></TactForm>'
      })
    )
    value.value = 7
    await flushPromises()
    await wrapper.get("form").trigger("reset")
    expect(value.value).toBe(2)
  })

  it("does not take the search of a control for its value", async () => {
    const form = mountField(TactMultiSelectPopover, {
      options,
      searchable: true,
      modelValue: ["a"],
      open: true
    })
    await flushPromises()
    const search = document.querySelector<HTMLInputElement>('input[placeholder="Search"]')!
    search.value = "Beta"
    search.dispatchEvent(new Event("input"))
    await submit(form)
    expect(form.emitted("submit")![0]![0]).toEqual({ field: ["a"] })
    form.unmount()
  })

  it.each([
    [TactDateRangeField, { start: "2026-05-09", end: "2026-05-01" }],
    [TactTimeRangeField, { start: "18:00", end: "09:00" }],
    [TactYearRangePicker, { start: "2030", end: "2020" }]
  ])("does not submit a range that ends before it starts", async (component, modelValue) => {
    const props = {
      ...{ label: "x", startLabel: "from", endLabel: "to", minYear: 2000, maxYear: 2040 },
      orderError: "The end is before the start"
    }
    const form = mountField(component, { ...props, modelValue }, { required: false })
    await submit(form)
    expect(form.emitted("submit")).toBeUndefined()
    expect(form.get('[role="alert"]').text()).toBe(props.orderError)
    form.unmount()

    const overnight = mountField(TactTimeRangeField, {
      ...props,
      modelValue: { start: "22:00", end: "06:00" },
      allowOvernight: true
    })
    await submit(overnight)
    expect(overnight.emitted("submit")).toHaveLength(1)
    overnight.unmount()
  })

  it("leaves a control it does not know to the app", async () => {
    const form = mount(TactForm, {
      slots: { default: () => h(TactFormField, { required: true }, () => h("input")) }
    })
    await submit(form)
    expect(form.emitted("submit")).toHaveLength(1)
  })
})

describe("Popups without a field", () => {
  it.each<[string, Component, Record<string, unknown>]>([
    ["TactColorPicker", TactColorPicker, {}],
    ["TactDateRangePicker", TactDateRangePicker, {}],
    ["TactMonthRangePicker", TactMonthRangePicker, {}],
    ["TactMultiSelectPopover", TactMultiSelectPopover, { options }]
  ])("%s has the name of its trigger", async (_, component, props) => {
    const wrapper = mount(component, { props, attachTo: document.body })
    await wrapper.get("button").trigger("click")
    await flushPromises()
    const popup = document.querySelector('[role="dialog"]')!
    const label = popup.getAttribute("aria-labelledby")!
    expect(document.getElementById(label)?.tagName).toBe("BUTTON")
    wrapper.unmount()
  })
})

describe("TactFormField", () => {
  const mountInputs = (props: Record<string, unknown>, ids: (string | undefined)[]) =>
    mount(TactFormField, {
      props: { label: "Period", ...props },
      slots: { default: () => ids.map((id) => h(TactInput, { id })) }
    })
  const idsOf = (wrapper: ReturnType<typeof mountInputs>) =>
    wrapper.findAll("input").map((input) => input.attributes("id"))

  it("keeps the ids of the app and points the label at them", async () => {
    const wrapper = mountInputs({}, ["from", "to"])
    await flushPromises()
    expect(idsOf(wrapper)).toEqual(["from", "to"])
    expect(wrapper.get("label").attributes("for")).toBe("from")
  })

  it("gives its own id to the first control only", async () => {
    const wrapper = mountInputs({ forId: "period", hint: "Both days count" }, [
      undefined,
      undefined
    ])
    await flushPromises()
    const [first, second] = idsOf(wrapper)
    expect(first).toBe("period")
    expect(second).not.toBe("period")
    expect(wrapper.get("label").attributes("for")).toBe("period")
    for (const input of wrapper.findAll("input"))
      expect(input.attributes("aria-describedby")).toBe("period-hint")
  })

  it("is not invalid because of an empty error slot", async () => {
    const wrapper = mount(TactFormField, {
      props: { hint: "Hint", forId: "x" },
      slots: {
        default: () => h(TactInput),
        error: ({ error }: { error?: string }) => (error ? h("b", error) : undefined)
      }
    })
    const input = wrapper.get("input")
    expect(input.attributes("aria-invalid")).toBeUndefined()
    expect(wrapper.text()).toBe("Hint")

    await wrapper.setProps({ error: "Wrong" })
    expect(input.attributes("aria-invalid")).toBe("true")
    expect(input.attributes("aria-describedby")).toBe("x-feedback")
    expect(wrapper.get("#x-feedback b").text()).toBe("Wrong")
    expect(wrapper.text()).toBe("Wrong")
  })
})
