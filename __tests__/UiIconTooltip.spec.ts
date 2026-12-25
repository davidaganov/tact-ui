import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { h } from "vue"
import { TooltipRoot } from "reka-ui"
import { Check } from "@lucide/vue"
import { TactIcon, TactProvider, TactTooltip } from "../src"

describe("TactIcon", () => {
  it("renders provided icon component with size and strokeWidth", () => {
    const wrapper = mount(TactIcon, {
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

describe("TactTooltip", () => {
  it("passes slot through directly when content is empty", () => {
    const wrapper = mount(TactTooltip, {
      slots: { default: '<span data-testid="trigger">Trigger</span>' }
    })

    expect(wrapper.find('[data-testid="trigger"]').exists()).toBe(true)
  })

  it("renders trigger when content is provided", () => {
    const wrapper = mount(TactTooltip, {
      props: { content: "Tooltip label", testId: "tooltip-content" },
      slots: { default: '<button type="button">Hover</button>' }
    })

    expect(wrapper.find("button").text()).toBe("Hover")
  })

  it.each([
    ["the provider delay", {}, 900],
    ["its own delay", { delayDuration: 0 }, 0]
  ])("uses %s", (_name, props, expected) => {
    const wrapper = mount(TactProvider, {
      props: { tooltipDelayDuration: 900 },
      slots: {
        default: () =>
          h(TactTooltip, { content: "Tip", ...props }, { default: () => h("button", "Hover") })
      }
    })
    expect(wrapper.getComponent(TooltipRoot).props("delayDuration")).toBe(expected)
  })
})
