import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { Check } from "@lucide/vue"
import { UiIcon, UiTooltip } from "../src"

describe("UiIcon", () => {
  it("renders provided icon component with size and strokeWidth", () => {
    const wrapper = mount(UiIcon, {
      props: {
        icon: Check,
        size: 24,
        strokeWidth: 2.5
      }
    })

    const svg = wrapper.find("svg")
    expect(svg.exists()).toBe(true)
    expect(svg.attributes("width")).toBe("24")
    expect(svg.attributes("height")).toBe("24")
    expect(svg.attributes("stroke-width")).toBe("2.5")
  })
})

describe("UiTooltip", () => {
  it("passes slot through directly when content is empty", () => {
    const wrapper = mount(UiTooltip, {
      slots: { default: '<span data-testid="trigger">Trigger</span>' }
    })

    expect(wrapper.find('[data-testid="trigger"]').exists()).toBe(true)
  })

  it("renders trigger when content is provided", () => {
    const wrapper = mount(UiTooltip, {
      props: { content: "Tooltip label", testId: "tooltip-content" },
      slots: { default: '<button type="button">Hover</button>' }
    })

    expect(wrapper.find("button").text()).toBe("Hover")
  })
})
