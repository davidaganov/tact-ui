import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { Search } from "@lucide/vue"
import { TactInput } from "../src"

describe("TactInput", () => {
  it("renders input, reflects v-model, and emits updates", async () => {
    const wrapper = mount(TactInput, {
      props: { modelValue: "Initial", placeholder: "Enter text" }
    })

    const input = wrapper.find("input")
    expect(input.exists()).toBe(true)
    expect((input.element as HTMLInputElement).value).toBe("Initial")
    expect(input.attributes("placeholder")).toBe("Enter text")

    await input.setValue("Updated")
    expect((wrapper.emitted("update:modelValue") as string[][])[0]?.[0]).toBe("Updated")
  })

  it("renders label with generated id when id prop is omitted", () => {
    const wrapper = mount(TactInput, {
      props: { label: "Email" }
    })

    const label = wrapper.find("label")
    const input = wrapper.find("input")
    expect(label.exists()).toBe(true)
    expect(label.text()).toBe("Email")
    expect(label.attributes("for")).toBeTruthy()
    expect(input.attributes("id")).toBe(label.attributes("for"))
  })

  it("renders error border and message even without label", () => {
    const wrapper = mount(TactInput, {
      props: { error: "Required field" }
    })

    expect(wrapper.text()).toContain("Required field")
    expect(wrapper.html()).toContain("border-danger")
  })

  it("renders leading icon, sm size, and disabled state", () => {
    const wrapper = mount(TactInput, {
      props: { leadingIcon: Search, size: "sm", disabled: true }
    })

    expect(wrapper.find("svg").exists()).toBe(true)
    expect(wrapper.get(".group").classes()).toContain("h-(--ui-input-height-sm)")
    expect((wrapper.find("input").element as HTMLInputElement).disabled).toBe(true)
  })

  it("exposes focus method", () => {
    const wrapper = mount(TactInput, { attachTo: document.body })
    wrapper.vm.focus()
    expect(document.activeElement).toBe(wrapper.find("input").element)
    wrapper.unmount()
  })
})
