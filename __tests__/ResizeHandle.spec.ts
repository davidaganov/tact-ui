import { mount } from "@vue/test-utils"
import { afterEach, describe, expect, it } from "vitest"
import { nextTick } from "vue"
import { TactResizeHandle } from "../src"

const mountHandle = (props: { orientation: "horizontal" | "vertical"; disabled?: boolean }) =>
  mount(TactResizeHandle, { attachTo: document.body, props })
const pointer = (type: string, init: PointerEventInit) =>
  new PointerEvent(type, { bubbles: true, pointerId: 1, ...init })

afterEach(() => {
  document.body.innerHTML = ""
})

describe("TactResizeHandle", () => {
  it.each([
    ["vertical", { clientX: 100 }, { clientX: 130, clientY: 500 }],
    ["horizontal", { clientY: 100 }, { clientX: 500, clientY: 130 }]
  ] as const)("reports the distance of a %s drag", (orientation, from, to) => {
    const wrapper = mountHandle({ orientation })
    const { element } = wrapper

    element.dispatchEvent(pointer("pointermove", to))
    expect(wrapper.emitted()).not.toHaveProperty("resize")

    element.dispatchEvent(pointer("pointerdown", from))
    expect(document.body.style.userSelect).toBe("none")
    element.dispatchEvent(pointer("pointermove", to))
    // A second finger neither moves nor ends the drag
    element.dispatchEvent(pointer("pointermove", { clientX: 900, clientY: 900, pointerId: 2 }))
    element.dispatchEvent(pointer("pointerup", { pointerId: 2 }))
    expect(wrapper.emitted("resizeEnd")).toBeUndefined()

    element.dispatchEvent(pointer("pointerup", to))
    element.dispatchEvent(pointer("pointermove", { clientX: 900, clientY: 900 }))
    expect(wrapper.emitted("resizeStart")).toHaveLength(1)
    expect(wrapper.emitted("resize")).toEqual([[30]])
    expect(wrapper.emitted("resizeEnd")).toHaveLength(1)
    expect(document.body.style.userSelect).toBe("")
    wrapper.unmount()
  })

  it.each([
    ["vertical", "ArrowLeft", "ArrowRight", "ArrowUp"],
    ["horizontal", "ArrowUp", "ArrowDown", "ArrowLeft"]
  ] as const)(
    "moves a %s handle with the arrow keys",
    async (orientation, back, forward, other) => {
      const wrapper = mountHandle({ orientation })
      await wrapper.trigger("keydown", { key: back })
      await wrapper.trigger("keydown", { key: forward, shiftKey: true })
      await wrapper.trigger("keydown", { key: other })

      expect(wrapper.emitted("resize")).toEqual([[-10], [50]])
      expect(wrapper.emitted("resizeStart")).toHaveLength(2)
      expect(wrapper.emitted("resizeEnd")).toHaveLength(2)
      wrapper.unmount()
    }
  )

  it("is a separator with a name and a position", async () => {
    const wrapper = mountHandle({ orientation: "vertical" })
    await nextTick()
    expect(wrapper.attributes()).toMatchObject({
      role: "separator",
      tabindex: "0",
      "aria-label": "Resize",
      "aria-orientation": "vertical",
      "aria-valuenow": "0"
    })
    wrapper.unmount()
  })

  it("ignores the pointer and the keyboard while it is disabled", async () => {
    const wrapper = mountHandle({ orientation: "vertical", disabled: true })
    expect(wrapper.attributes("tabindex")).toBeUndefined()

    wrapper.element.dispatchEvent(pointer("pointerdown", { clientX: 100 }))
    wrapper.element.dispatchEvent(pointer("pointermove", { clientX: 130 }))
    await wrapper.trigger("keydown", { key: "ArrowRight" })
    expect(wrapper.emitted("resizeStart")).toBeUndefined()
    expect(wrapper.emitted("resize")).toBeUndefined()
    wrapper.unmount()
  })
})
