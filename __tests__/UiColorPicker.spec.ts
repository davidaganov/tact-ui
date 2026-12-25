import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it } from "vitest"
import { nextTick } from "vue"
import { TactColorPicker } from "../src"

describe("TactColorPicker", () => {
  const wrappers: ReturnType<typeof mount>[] = []

  afterEach(() => {
    wrappers.forEach((w) => w.unmount())
    wrappers.length = 0
  })

  it("renders trigger with current hex color and opens popover with presets", async () => {
    const wrapper = mount(TactColorPicker, {
      attachTo: document.body,
      props: {
        modelValue: "#7251b5",
        label: "Accent color",
        presets: ["#7251b5", "#2563eb"],
        showRgb: true
      }
    })
    wrappers.push(wrapper)

    expect(wrapper.text()).toContain("Accent color")
    expect(wrapper.text().toLowerCase()).toContain("#7251b5")

    await wrapper.find("button").trigger("click")
    await flushPromises()
    await nextTick()

    const hexInput = document.body.querySelector('input[aria-label="Hex color"]')
    expect(hexInput).not.toBeNull()
  })
})
