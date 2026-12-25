import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import { h, nextTick } from "vue"
import { AppKitProvider, BaseConfirmDialog } from "../src"
import { ru } from "../src/locales"

describe("BaseConfirmDialog", () => {
  it("renders title, subtitle, default labels from AppKitProvider, and emits confirm on click", async () => {
    const onUpdate = vi.fn()
    const onConfirm = vi.fn()

    const wrapper = mount(AppKitProvider, {
      props: { locale: ru },
      slots: {
        default: () =>
          h(BaseConfirmDialog, {
            modelValue: true,
            title: "Delete record?",
            subtitle: "This cannot be undone.",
            confirmColor: "primary",
            "onUpdate:modelValue": onUpdate,
            onConfirm
          })
      }
    })

    await nextTick()
    expect(document.body.textContent).toContain("Delete record?")
    expect(document.body.textContent).toContain("This cannot be undone.")
    expect(document.body.textContent).toContain("Подтвердить")
    expect(document.body.textContent).toContain("Отмена")

    const confirmBtn = Array.from(document.body.querySelectorAll("button")).find(
      (btn) => btn.textContent?.trim() === "Подтвердить"
    )
    expect(confirmBtn).toBeDefined()
    confirmBtn!.click()
    await nextTick()

    expect(onUpdate).toHaveBeenCalledWith(false)
    expect(onConfirm).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it("keeps dialog open when autoClose is false", async () => {
    const onUpdate = vi.fn()
    const onConfirm = vi.fn()

    const wrapper = mount(BaseConfirmDialog, {
      props: {
        modelValue: true,
        title: "Reset?",
        confirmText: "Proceed",
        autoClose: false,
        "onUpdate:modelValue": onUpdate,
        onConfirm
      }
    })

    await nextTick()
    const proceedBtn = Array.from(document.body.querySelectorAll("button")).find(
      (btn) => btn.textContent?.trim() === "Proceed"
    )
    proceedBtn!.click()
    await nextTick()

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onUpdate).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it("is described by its subtitle", async () => {
    const wrapper = mount(BaseConfirmDialog, {
      attachTo: document.body,
      props: { modelValue: true, title: "Delete?", subtitle: "This cannot be undone." }
    })
    await flushPromises()
    const dialog = document.body.querySelector('[role="dialog"]')!
    const description = document.getElementById(dialog.getAttribute("aria-describedby") ?? "")
    expect(description?.textContent).toContain("This cannot be undone.")
    wrapper.unmount()
  })
})
