import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { UiTextarea } from "../src"

describe("UiTextarea", () => {
  it("renders a textarea element", () => {
    const wrapper = mount(UiTextarea)
    expect(wrapper.find("textarea").exists()).toBe(true)
  })

  it("reflects modelValue via v-model", () => {
    const wrapper = mount(UiTextarea, {
      props: { modelValue: "Hello" }
    })

    expect((wrapper.find("textarea").element as HTMLTextAreaElement).value).toBe("Hello")
  })

  it("emits update:modelValue on input", async () => {
    const wrapper = mount(UiTextarea)
    await wrapper.find("textarea").setValue("New text")

    expect(wrapper.emitted("update:modelValue")).toBeTruthy()
    expect((wrapper.emitted("update:modelValue") as string[][])[0]?.[0]).toBe("New text")
  })

  it("applies placeholder, rows, and disabled props", () => {
    const wrapper = mount(UiTextarea, {
      props: { placeholder: "Write reason here...", rows: 6, disabled: true }
    })

    const el = wrapper.find("textarea")
    expect(el.attributes("placeholder")).toBe("Write reason here...")
    expect(el.attributes("rows")).toBe("6")
    expect((el.element as HTMLTextAreaElement).disabled).toBe(true)
  })

  it("renders label with auto id and error without label", () => {
    const withLabel = mount(UiTextarea, { props: { label: "Description" } })
    const label = withLabel.find("label")
    expect(label.exists()).toBe(true)
    expect(withLabel.find("textarea").attributes("id")).toBe(label.attributes("for"))

    const withError = mount(UiTextarea, { props: { error: "Too short" } })
    expect(withError.text()).toContain("Too short")
    expect(withError.html()).toContain("border-danger")
  })
})
