import { flushPromises } from "@vue/test-utils"
import { mount as mountWithI18n } from "@vue/test-utils"
import { afterEach, describe, expect, it } from "vitest"
import { nextTick } from "vue"
import PinInput from "../src/components/ui/TactPinInput.vue"

let currentWrapper: ReturnType<typeof mountWithI18n> | null = null

const mountPinInput = (props: Record<string, unknown> = {}) => {
  currentWrapper = mountWithI18n(PinInput, {
    props,
    attachTo: document.body
  })
  return currentWrapper
}

afterEach(() => {
  currentWrapper?.unmount()
  currentWrapper = null
})

describe("PinInput", () => {
  it("renders default 6 inputs", () => {
    const wrapper = mountPinInput()
    const inputs = wrapper.findAll("input")
    expect(inputs).toHaveLength(6)
  })

  it("renders custom length", () => {
    const wrapper = mountPinInput({ length: 4 })
    const inputs = wrapper.findAll("input")
    expect(inputs).toHaveLength(4)
  })

  it("populates digits from modelValue prop", async () => {
    const wrapper = mountPinInput({ modelValue: "123456" })
    await nextTick()

    const inputs = wrapper.findAll("input")
    expect(inputs[0]?.element.value).toBe("1")
    expect(inputs[1]?.element.value).toBe("2")
    expect(inputs[2]?.element.value).toBe("3")
    expect(inputs[3]?.element.value).toBe("4")
    expect(inputs[4]?.element.value).toBe("5")
    expect(inputs[5]?.element.value).toBe("6")
  })

  it("emits update:modelValue and complete when typing all digits", async () => {
    const wrapper = mountPinInput({ length: 3 })
    const inputs = wrapper.findAll("input")

    await inputs[0]!.setValue("1")
    expect(wrapper.emitted("update:modelValue")).toBeTruthy()
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["1"])

    await inputs[1]!.setValue("2")
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["12"])

    await inputs[2]!.setValue("3")
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["123"])
    expect(wrapper.emitted("complete")).toBeTruthy()
    expect(wrapper.emitted("complete")?.at(-1)).toEqual(["123"])
  })

  it("handles paste event and populates digits", async () => {
    const wrapper = mountPinInput({ length: 6 })
    const firstInput = wrapper.find("input")

    await firstInput.trigger("paste", {
      clipboardData: {
        getData: () => "987654"
      }
    })
    await nextTick()
    await flushPromises()

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["987654"])
    expect(wrapper.emitted("complete")?.at(-1)).toEqual(["987654"])
  })

  it("applies error and success class modifiers", () => {
    const errWrapper = mountPinInput({ error: true })
    expect(errWrapper.get("input").attributes("aria-invalid")).toBe("true")
    expect(errWrapper.find(".text-danger-ink").exists()).toBe(true)

    const successWrapper = mountPinInput({ success: true })
    expect(successWrapper.find(".text-success-ink").exists()).toBe(true)
  })

  it("disables all inputs when disabled prop is true", () => {
    const wrapper = mountPinInput({ disabled: true })
    const inputs = wrapper.findAll("input")
    for (const input of inputs) {
      expect(input.attributes("disabled")).toBeDefined()
    }
  })

  it("sets proper accessibility attributes on inputs", () => {
    const wrapper = mountPinInput({ length: 4, error: true })
    const inputs = wrapper.findAll("input")
    expect(inputs).toHaveLength(4)
    expect(inputs[0]?.attributes("aria-label")).toBe("Digit 1 of 4")
    expect(inputs[3]?.attributes("aria-label")).toBe("Digit 4 of 4")
    expect(inputs[0]?.attributes("aria-invalid")).toBe("true")
  })

  it("accepts the whole code that a phone fills in from an SMS", async () => {
    const wrapper = mountPinInput({ length: 6 })
    const inputs = wrapper.findAll("input")
    expect(inputs.map((input) => input.attributes("autocomplete"))).toEqual([
      "one-time-code",
      ...Array(5).fill("off")
    ])
    // `maxlength="1"` would cut the code down to its first digit
    expect(Number(inputs[0]!.attributes("maxlength"))).toBe(6)

    await inputs[0]!.setValue("482913")
    await nextTick()
    expect(inputs.map((input) => input.element.value).join("")).toBe("482913")
    expect(wrapper.emitted("update:modelValue")).toEqual([["482913"]])
    expect(wrapper.emitted("complete")).toEqual([["482913"]])
    expect(document.activeElement).toBe(inputs[5]!.element)
  })

  it("replaces a digit when another one is typed next to it", async () => {
    const wrapper = mountPinInput({ modelValue: "1234", length: 4 })
    const inputs = wrapper.findAll("input")
    await inputs[0]!.setValue("17")
    await nextTick()
    expect(inputs.map((input) => input.element.value).join("")).toBe("7234")
    expect(document.activeElement).toBe(inputs[1]!.element)
  })
})
