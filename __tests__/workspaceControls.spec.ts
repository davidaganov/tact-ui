import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import { h } from "vue"
import { renderToString } from "vue/server-renderer"
import {
  TactAccordion,
  TactButton,
  TactCalendar,
  TactDateField,
  TactEditable,
  TactListbox,
  TactPillGroup,
  TactStepper,
  TactTagGroup,
  TactTimeField,
  TactTree
} from "../src"

const options = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
  { value: "c", label: "C" }
]
describe("Workspace controls", () => {
  it("keeps ordinary buttons momentary and emits controlled toggle state only on request", async () => {
    const wrapper = mount(TactButton, { slots: { default: "Pin" } })
    await wrapper.trigger("click")
    expect(wrapper.attributes("aria-pressed")).toBeUndefined()
    expect(wrapper.emitted("update:pressed")).toBeUndefined()
    await wrapper.setProps({ pressed: false })
    await wrapper.trigger("click")
    expect(wrapper.emitted("update:pressed")).toEqual([[true]])
    await wrapper.setProps({ pressed: true, disabled: true })
    await wrapper.trigger("click")
    expect(wrapper.attributes("aria-pressed")).toBe("true")
    expect(wrapper.emitted("update:pressed")).toHaveLength(1)
  })
  it("keeps legacy toggle events and skips disabled pills", async () => {
    const wrapper = mount(TactPillGroup, {
      props: { options, selectedValues: ["a"], disabledValues: ["b"] },
      attachTo: document.body
    })
    const buttons = wrapper.findAll("button")
    await buttons[0].trigger("keydown", { key: "ArrowRight" })
    expect(document.activeElement).toBe(buttons[2].element)
    await buttons[2].trigger("click")
    expect(wrapper.emitted("toggle")).toEqual([["c"]])
    expect(wrapper.emitted("update:selectedValues")).toEqual([[["a", "c"]]])
    wrapper.unmount()
  })
  it("expands multiple sections independently", async () => {
    const wrapper = mount(TactAccordion, {
      props: { items: options, multiple: true, modelValue: ["a"] }
    })
    await wrapper.findAll("button")[1].trigger("click")
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["a", "b"]])
    wrapper.unmount()
  })
  it("blocks the next step until the current error clears", async () => {
    const wrapper = mount(TactStepper, {
      props: { label: "Setup", steps: [{ label: "Account", error: "Required" }, { label: "Team" }] }
    })
    const next = wrapper.findAll("button")[1]
    expect(next.attributes("disabled")).toBeDefined()
    await wrapper.setProps({ steps: [{ label: "Account" }, { label: "Team" }] })
    await next.trigger("keydown", { key: "Enter" })
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([2])
    wrapper.unmount()
  })
  it("removes only the chosen tag", async () => {
    const wrapper = mount(TactTagGroup, { props: { label: "Filters", modelValue: ["One", "Two"] } })
    await wrapper.get("button").trigger("click")
    expect(wrapper.emitted("update:modelValue")).toEqual([[["Two"]]])
    expect(wrapper.emitted("remove")).toEqual([[["One"]]])
    wrapper.unmount()
  })
  it("keeps disabled options out of selection", async () => {
    const wrapper = mount(TactListbox, {
      props: {
        label: "Items",
        options: [{ value: "a", label: "A", disabled: true }, options[1]],
        modelValue: "b"
      }
    })
    await wrapper.get('[role="option"]').trigger("click")
    expect(wrapper.emitted("update:modelValue")).toBeUndefined()
    wrapper.unmount()
  })
  it("renders expanded nodes and selects by stable key on the server", async () => {
    const html = await renderToString(
      h(TactTree, {
        label: "Files",
        items: [{ value: "root", label: "Files", children: options }],
        expanded: ["root"],
        modelValue: "c"
      })
    )
    expect(html).toContain('aria-expanded="true"')
    expect(html).toContain('aria-selected="true"')
  })
  it("guards against duplicate saves while awaiting the result", async () => {
    let resolve: () => void = () => {}
    const save = vi.fn(
      () =>
        new Promise<void>((done) => {
          resolve = done
        })
    )
    const wrapper = mount(TactEditable, { props: { label: "Name", modelValue: "Old", save } })
    await wrapper.get("button").trigger("click")
    await wrapper.get("input").setValue("New")
    await wrapper.get("input").trigger("keydown", { key: "Enter" })
    await wrapper.get("input").trigger("keydown", { key: "Enter" })
    expect(save).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted("commit")).toBeUndefined()
    resolve()
    await flushPromises()
    expect(wrapper.emitted("commit")).toEqual([["New"]])
    wrapper.unmount()
  })
  it("renders a bounded inline calendar without opening a popover", async () => {
    const wrapper = mount(TactCalendar, {
      props: { modelValue: "2026-08-12", min: "2026-08-10", max: "2026-08-14", locale: "en" }
    })
    const day = (value: string) =>
      wrapper.findAll("button").find((button) => button.text() === value)!
    await day("15").trigger("click")
    expect(wrapper.emitted("update:modelValue")).toBeUndefined()
    await day("13").trigger("click")
    await flushPromises()
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["2026-08-13"])
    wrapper.unmount()
  })
  it("uses localized date and 24-hour time segments", () => {
    const date = mount(TactDateField, {
      props: { label: "Day", locale: "en-US", modelValue: "2026-08-12" }
    })
    expect(date.findAll('[role="spinbutton"]').map((segment) => segment.text())).toEqual([
      "8",
      "12",
      "2026"
    ])
    const time = mount(TactTimeField, {
      props: { label: "Time", locale: "en-US", modelValue: "18:45" }
    })
    expect(time.findAll('[role="spinbutton"]').map((segment) => segment.text())).toEqual([
      "18",
      "45"
    ])
    time.unmount()
    date.unmount()
  })
})
