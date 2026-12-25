import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { TactScrollBlock } from "../src"

describe("TactScrollBlock", () => {
  it("renders slot content and exposes scrollToBottom and contentElement", async () => {
    const wrapper = mount(TactScrollBlock, {
      props: {
        height: "120px",
        offsetX: 8,
        offsetY: 4
      },
      slots: {
        default: '<div data-testid="scroll-inner">Content</div>'
      }
    })

    expect(wrapper.find('[data-testid="scroll-inner"]').text()).toBe("Content")
    expect(typeof wrapper.vm.scrollToBottom).toBe("function")
    expect(typeof wrapper.vm.contentElement).toBe("function")

    const viewport = wrapper.get("[data-reka-scroll-area-viewport]").element
    Object.defineProperty(viewport, "scrollHeight", { value: 480 })
    await wrapper.vm.scrollToBottom()
    expect(viewport.scrollTop).toBe(480)
  })
})
