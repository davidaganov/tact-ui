import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { UiScrollBlock } from "../src"

describe("UiScrollBlock", () => {
  it("renders slot content and exposes scrollToBottom and contentElement", async () => {
    const wrapper = mount(UiScrollBlock, {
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
    await expect(wrapper.vm.scrollToBottom()).resolves.toBeUndefined()
  })
})
