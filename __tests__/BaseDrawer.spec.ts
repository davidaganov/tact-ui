import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { defineComponent, nextTick, ref } from "vue"
import {
  BaseDrawer,
  BaseDrawerActions,
  BaseDrawerBody,
  useDocumentScrollLock,
  useManagerCloseConfirmProvider,
  useManagerUnsavedChanges
} from "../src"

describe("BaseDrawer, BaseDrawerBody, BaseDrawerActions & composables", () => {
  afterEach(() => {
    document.documentElement.style.overflow = ""
    document.body.style.overflow = ""
  })

  it("BaseDrawer renders split title/subtitle, attrs, footer slot, and locks document scroll", async () => {
    const open = ref(true)
    const Host = defineComponent({
      components: { BaseDrawer },
      setup() {
        return { open }
      },
      template: `
        <base-drawer
          v-model="open"
          title="Users • Manager • Details"
          data-testid="drawer-panel"
        >
          <p>Drawer body</p>
          <template #footer>Footer content</template>
        </base-drawer>
      `
    })

    const wrapper = mount(Host)
    await nextTick()

    const panel = document.body.querySelector('[data-testid="drawer-panel"]')
    expect(panel).not.toBeNull()
    expect(panel!.textContent).toContain("Users • Manager")
    expect(panel!.textContent).toContain("Details")
    expect(panel!.textContent).toContain("Footer content")
    expect(document.documentElement.style.overflow).toBe("hidden")

    open.value = false
    await nextTick()
    expect(document.documentElement.style.overflow).toBe("")
    wrapper.unmount()
  })

  it("BaseDrawer intercepts close with confirm dialog when closeConfirm is true", async () => {
    const open = ref(true)
    const onClose = vi.fn()
    const Host = defineComponent({
      components: { BaseDrawer },
      setup() {
        return { open, onClose }
      },
      template: `
        <base-drawer
          v-model="open"
          title="Edit"
          :close-confirm="true"
          close-confirm-text="Unsaved work will be lost"
          @close="onClose"
        />
      `
    })

    const wrapper = mount(Host)
    await nextTick()

    const closeBtn = document.body.querySelector('button[aria-label="Close"]') as HTMLButtonElement
    closeBtn.click()
    await nextTick()

    expect(open.value).toBe(true)
    expect(onClose).not.toHaveBeenCalled()
    expect(document.body.textContent).toContain("Unsaved work will be lost")

    const confirmBtns = Array.from(document.body.querySelectorAll("button")).filter(
      (btn) => btn.textContent?.trim() === "Close"
    )
    confirmBtns[confirmBtns.length - 1]!.click()
    await nextTick()

    expect(open.value).toBe(false)
    expect(onClose).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it("asks before Escape closes the drawer but lets the parent close it", async () => {
    const open = ref(true)
    const onClose = vi.fn()
    const wrapper = mount(
      defineComponent({
        components: { BaseDrawer },
        setup: () => ({ open, onClose }),
        template: `<base-drawer v-model="open" title="Edit" close-confirm
          close-confirm-text="Unsaved work will be lost" @close="onClose" />`
      }),
      { attachTo: document.body }
    )
    await flushPromises()
    const isAsking = () => document.body.textContent?.includes("Unsaved work will be lost")

    document.body
      .querySelector('[role="dialog"]')!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    await flushPromises()
    expect(open.value).toBe(true)
    expect(isAsking()).toBe(true)

    open.value = false
    await flushPromises()
    expect(open.value).toBe(false)
    expect(isAsking()).toBe(false)
    expect(onClose).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it("is described only when it has a description", async () => {
    const wrapper = mount(BaseDrawer, {
      attachTo: document.body,
      props: { modelValue: true, description: "All fields are optional" }
    })
    await flushPromises()
    const dialog = document.body.querySelector('[role="dialog"]')!
    const id = dialog.getAttribute("aria-describedby")!
    expect(document.getElementById(id)?.textContent).toContain("All fields are optional")

    await wrapper.setProps({ description: undefined })
    expect(dialog.hasAttribute("aria-describedby")).toBe(false)
    wrapper.unmount()
  })

  it.each([
    [{ showBack: true }, "Back"],
    [{ showBack: false }, undefined]
  ])("names the back button with %o", async (props, name) => {
    const wrapper = mount(BaseDrawer, {
      attachTo: document.body,
      props: { modelValue: true, title: "Edit", ...props }
    })
    await flushPromises()
    const names = Array.from(document.body.querySelectorAll('[role="dialog"] button'), (button) =>
      button.getAttribute("aria-label")
    )
    expect(names).toEqual(name ? [name, "Close"] : ["Close"])
    wrapper.unmount()
  })

  it("BaseDrawerBody & BaseDrawerActions support custom tag and layout variants", () => {
    const body = mount(BaseDrawerBody, {
      props: { as: "section" },
      attrs: { class: "gap-6" },
      slots: { default: "Inner" }
    })
    expect(body.element.tagName).toBe("SECTION")
    expect(body.classes()).toContain("gap-6")

    const gridActions = mount(BaseDrawerActions, {
      props: { layout: "grid", gridCols: 3 },
      slots: { default: "<button>Save</button>" }
    })
    expect(gridActions.classes()).toContain("drawer-actions--grid")
    expect((gridActions.element as HTMLElement).style.getPropertyValue("--grid-cols")).toBe("3")

    const fixedActions = mount(BaseDrawerActions, {
      props: { layout: "full-fixed" },
      slots: { default: "<button>Done</button>" }
    })
    expect(fixedActions.classes()).toContain("drawer-actions--fixed")
  })

  it("useDocumentScrollLock ref-counts locks and useManagerCloseConfirm tracks dirty state", async () => {
    const lockA = ref(true)
    const lockB = ref(true)
    const LockHost = defineComponent({
      setup() {
        useDocumentScrollLock(lockA)
        useDocumentScrollLock(lockB)
        return {}
      },
      template: "<div />"
    })
    const lockWrapper = mount(LockHost)
    expect(document.documentElement.style.overflow).toBe("hidden")

    lockA.value = false
    await nextTick()
    expect(document.documentElement.style.overflow).toBe("hidden")

    lockB.value = false
    await nextTick()
    expect(document.documentElement.style.overflow).toBe("")
    lockWrapper.unmount()

    const dirty = ref(false)
    let parentContext!: ReturnType<typeof useManagerCloseConfirmProvider>
    const Child = defineComponent({
      setup() {
        useManagerUnsavedChanges(dirty, ref("Custom confirm"))
        return {}
      },
      template: "<div />"
    })
    const Parent = defineComponent({
      components: { Child },
      setup() {
        parentContext = useManagerCloseConfirmProvider()
        return {}
      },
      template: "<child />"
    })
    const managerWrapper = mount(Parent)
    expect(parentContext.closeConfirm.value).toBe(false)

    dirty.value = true
    await nextTick()
    expect(parentContext.closeConfirm.value).toBe(true)
    expect(parentContext.closeConfirmText.value).toBe("Custom confirm")

    parentContext.resetCloseConfirm()
    expect(parentContext.closeConfirm.value).toBe(false)
    expect(parentContext.closeConfirmText.value).toBeUndefined()
    managerWrapper.unmount()
  })
})
