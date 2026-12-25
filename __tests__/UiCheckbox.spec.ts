import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { defineComponent, ref } from "vue"
import { TactCheckbox } from "../src"

describe("TactCheckbox", () => {
  it("reflects initial true modelValue and displays checked state", () => {
    const TestComponent = defineComponent({
      components: { TactCheckbox },
      setup() {
        const val = ref(true)
        return { val }
      },
      template: '<tact-checkbox id="check-1" v-model="val" />'
    })

    const wrapper = mount(TestComponent)
    const btn = wrapper.find("button")
    expect(btn.attributes("aria-checked")).toBe("true")
    expect(btn.attributes("data-state")).toBe("checked")
  })

  it("toggles value on button click via v-model", async () => {
    const TestComponent = defineComponent({
      components: { TactCheckbox },
      setup() {
        const val = ref(false)
        return { val }
      },
      template: '<tact-checkbox id="check-2" v-model="val" />'
    })

    const wrapper = mount(TestComponent)
    const btn = wrapper.find("button")
    expect(btn.attributes("aria-checked")).toBe("false")

    await btn.trigger("click")
    expect(btn.attributes("aria-checked")).toBe("true")

    await btn.trigger("click")
    expect(btn.attributes("aria-checked")).toBe("false")
  })

  it("forwards data-testid and respects disabled prop", async () => {
    const wrapper = mount(TactCheckbox, {
      props: { disabled: true, modelValue: false },
      attrs: { "data-testid": "check-disabled" }
    })

    const btn = wrapper.find('[data-testid="check-disabled"]')
    expect(btn.exists()).toBe(true)
    expect(btn.attributes("disabled")).toBeDefined()

    await btn.trigger("click")
    expect(wrapper.emitted("update:modelValue")).toBeUndefined()
  })
})
