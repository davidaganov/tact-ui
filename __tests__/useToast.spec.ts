import { mount } from "@vue/test-utils"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createApp, h, nextTick } from "vue"
import { AppKitProvider, BaseToastContainer, createToast, useToast } from "../src"
import { ru } from "../src/locales"

describe("useToast & BaseToastContainer", () => {
  let toast: ReturnType<typeof createToast>

  beforeEach(() => {
    vi.useFakeTimers()
    toast = createToast()
  })

  afterEach(() => {
    toast.closeAll()
    vi.useRealTimers()
  })

  it("isolates notification queues between apps", () => {
    const first = createApp({}).use(toast).runWithContext(useToast)
    const second = createApp({}).use(createToast()).runWithContext(useToast)
    first.info("First app", { timeout: 0 })
    expect(first.items.value.map((item) => item.message)).toEqual(["First app"])
    expect(second.items.value).toEqual([])
  })

  it("resolves the installed toast after its module is reloaded", async () => {
    const app = createApp({}).use(toast)
    vi.resetModules()
    const reloaded = await import("../src/composables/useToast")
    expect(app.runWithContext(reloaded.useToast)).toBe(toast)
  })

  it("adds, updates, auto-dismisses, and invokes onClose callback", () => {
    const onClose = vi.fn()

    const id = toast.success("Saved", { timeout: 2000, onClose })
    expect(toast.exists(id)).toBe(true)
    expect(toast.getById(id)?.type).toBe("success")

    toast.update(id, { message: "Updated", timeout: 1000 })
    expect(toast.getById(id)?.message).toBe("Updated")

    vi.advanceTimersByTime(1000)
    expect(toast.exists(id)).toBe(false)
    expect(onClose).toHaveBeenCalledWith(id)
  })

  it("keeps persistent (-1) toasts and enforces maxStack", () => {
    toast.updateDefaults({ maxStack: 2 })

    const first = toast.info("First", { timeout: -1 })
    const second = toast.warning("Second", { timeout: 0 })
    const third = toast.error("Third", { timeout: 0 })

    expect(toast.exists(first)).toBe(false)
    expect(toast.exists(second)).toBe(true)
    expect(toast.exists(third)).toBe(true)

    vi.advanceTimersByTime(10000)
    expect(toast.items.value).toHaveLength(2)
  })

  it("invokes onClose when a toast is evicted from a full stack", () => {
    toast.updateDefaults({ maxStack: 1 })
    const onClose = vi.fn()

    const first = toast.info("First", { timeout: 0, onClose })
    toast.info("Second", { timeout: 0 })

    expect(toast.exists(first)).toBe(false)
    expect(onClose).toHaveBeenCalledWith(first)
  })

  it("removes a toast before calling onClose", () => {
    const onClose = vi.fn((id: string) => toast.close(id))
    const id = toast.info("Reentrant", { timeout: 0, onClose })

    expect(() => toast.close(id)).not.toThrow()
    expect(onClose).toHaveBeenCalledOnce()
    expect(toast.exists(id)).toBe(false)
  })

  it("renders localized toast items, actions, progress bar, and close button", async () => {
    const actionHandler = vi.fn()

    const id = toast.error("Network failed", {
      position: "top-right",
      showProgress: true,
      timeout: 4000,
      actions: [{ text: "Retry", variant: "outline", handler: actionHandler }]
    })

    const wrapper = mount(AppKitProvider, {
      props: { locale: ru },
      global: { plugins: [toast] },
      slots: {
        default: () => h(BaseToastContainer)
      }
    })

    const item = wrapper.find(`[data-toast-id="${id}"]`)
    expect(item.exists()).toBe(true)
    expect(item.text()).toContain("Ошибка")
    expect(item.text()).toContain("Network failed")
    expect(item.find('[data-testid="toast-progress-bar"]').exists()).toBe(true)

    const buttons = item.findAll("button")
    await buttons[1]!.trigger("click")
    expect(actionHandler).toHaveBeenCalledWith(id)

    await buttons[0]!.trigger("click")
    expect(toast.exists(id)).toBe(false)
    wrapper.unmount()
  })

  it("notifies every toast when all of them are closed", () => {
    const onClose = vi.fn()
    const ids = ["one", "two"].map((message) => toast.info(message, { timeout: 0, onClose }))
    toast.closeAll()
    expect(onClose.mock.calls).toEqual(ids.map((id) => [id]))
    expect(toast.items.value).toEqual([])
  })

  it("interrupts screen readers only for errors", async () => {
    const wrapper = mount(BaseToastContainer, { global: { plugins: [toast] } })
    toast.success("Saved", { timeout: 0 })
    toast.error("Failed", { timeout: 0 })
    await nextTick()
    const roles = wrapper.findAll("[data-toast-id]").map((item) => item.attributes("role"))
    expect(roles).toEqual(["status", "alert"])
    wrapper.unmount()
  })
})
