import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import { h, nextTick } from "vue"
import { DialogTitle } from "reka-ui"
import { TactDialog } from "../src"

describe("TactDialog", () => {
  it("renders dialog content when open and transitions to closed state", async () => {
    const wrapper = mount(TactDialog, {
      props: {
        modelValue: true,
        testId: "test-dialog"
      },
      slots: {
        default: () => [
          h(DialogTitle, null, { default: () => "Dialog title" }),
          h("p", "Dialog body")
        ]
      },
      attachTo: document.body
    })

    await nextTick()
    const dialog = document.body.querySelector('[data-testid="test-dialog"]')
    expect(dialog?.textContent).toContain("Dialog body")
    expect(dialog?.getAttribute("data-state")).toBe("open")

    await wrapper.setProps({ modelValue: false })
    await nextTick()
    expect(dialog?.getAttribute("data-state")).toBe("closed")
    wrapper.unmount()
  })

  it("applies consumer classes and attributes to the dialog content", async () => {
    const wrapper = mount(TactDialog, {
      props: { modelValue: true, customClass: "max-w-lg" },
      attrs: {
        class: ["max-w-xl", { "consumer-dialog": true }],
        "data-testid": "custom-dialog"
      },
      slots: { default: () => h(DialogTitle, null, { default: () => "Dialog title" }) },
      attachTo: document.body
    })

    await nextTick()
    const dialog = document.body.querySelector('[role="dialog"][data-testid="custom-dialog"]')
    expect(dialog?.classList.contains("consumer-dialog")).toBe(true)
    expect(dialog?.classList.contains("max-w-xl")).toBe(true)
    expect(dialog?.classList.contains("max-w-lg")).toBe(false)
    expect(dialog?.classList.contains("max-w-md")).toBe(false)
    wrapper.unmount()
  })

  it("does not refer to a missing description", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    const wrapper = mount(TactDialog, {
      props: { modelValue: true, testId: "plain" },
      slots: { default: () => h(DialogTitle, null, { default: () => "Dialog title" }) },
      attachTo: document.body
    })
    await flushPromises()
    const dialog = document.body.querySelector('[data-testid="plain"]')!
    expect(dialog.hasAttribute("aria-describedby")).toBe(false)
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
    wrapper.unmount()
  })
})
