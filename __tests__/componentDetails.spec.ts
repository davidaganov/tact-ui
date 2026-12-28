import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { defineComponent, h } from "vue"
import {
  createToast,
  TactBreadcrumb,
  TactDataTable,
  TactEntityAvatar,
  TactImagesPanel,
  TactNavigationMenu,
  TactProvider,
  TactReveal,
  TactSidebarNavItem,
  TactThemeConfigurator,
  TactToastContainer,
  type ToastInput,
  useDragDrop,
  useToast
} from "../src"
import { ru } from "../src/locales"

const RouterLink = defineComponent({
  props: { to: { type: [String, Object], required: true } },
  setup:
    (props, { slots }) =>
    () =>
      h("a", { "data-to": String(props.to) }, slots.default?.())
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.innerHTML = ""
})

describe("Messages", () => {
  const mountToasts = () => {
    let toast!: ReturnType<typeof useToast>
    const Probe = defineComponent({
      setup() {
        toast = useToast()
        return () => h(TactToastContainer)
      }
    })
    const wrapper = mount(Probe, { global: { plugins: [createToast()] }, attachTo: document.body })
    return { wrapper, notify: (options: ToastInput) => toast.notify(options), toast }
  }

  it("uses the default time for an option that is undefined", () => {
    vi.useFakeTimers()
    const { toast, notify, wrapper } = mountToasts()
    notify({ type: "info", message: "Saved", timeout: undefined })
    expect(toast.items.value).toHaveLength(1)
    vi.advanceTimersByTime(60_000)
    expect(toast.items.value).toHaveLength(0)
    wrapper.unmount()
  })

  it("does not take a message away from under the pointer", async () => {
    vi.useFakeTimers()
    const { toast, notify, wrapper } = mountToasts()
    notify({ type: "info", message: "Read me", timeout: 1000 })
    await wrapper.vm.$nextTick()
    const item = wrapper.get('[role="status"], [role="alert"]')
    await item.trigger("pointerenter")
    vi.advanceTimersByTime(5000)
    expect(toast.items.value).toHaveLength(1)
    await item.trigger("pointerleave")
    vi.advanceTimersByTime(1100)
    expect(toast.items.value).toHaveLength(0)
    wrapper.unmount()
  })
})

describe("Files and pictures", () => {
  it("does not let the browser open a file that is dropped on a disabled zone", () => {
    const onDrop = vi.fn()
    const { handleDrag } = useDragDrop({ allowedTypes: [], disabled: true, onDrop })
    const drop = new Event("drop", { cancelable: true }) as DragEvent
    handleDrag.drop(drop)
    expect(drop.defaultPrevented).toBe(true)
    expect(onDrop).not.toHaveBeenCalled()
  })

  it("selects no pictures in a disabled panel", async () => {
    const mountPanel = (disabled: boolean) =>
      mount(TactImagesPanel, {
        props: { items: [{ id: "1", url: "/a.png" }], selectable: true, disabled } as never
      })
    for (const disabled of [false, true]) {
      const panel = mountPanel(disabled)
      const image = panel.findComponent({ name: "TactImageItem" })
      image.vm.$emit("select")
      await flushPromises()
      expect(panel.emitted("select")?.length ?? 0).toBe(disabled ? 0 : 1)
    }
  })

  it("shows the letter when the picture failed before Vue was there", async () => {
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true)
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(0)
    const wrapper = mount(TactEntityAvatar, { props: { label: "Ann", src: "/gone.png" } })
    await flushPromises()
    expect(wrapper.find("img").exists()).toBe(false)
    expect(wrapper.text()).toBe("A")
  })
})

describe("Navigation", () => {
  it("cuts a long name in the breadcrumb at its end", () => {
    const items = [{ label: "A very long name", to: "/a" }, { label: "Here" }]
    const link = mount(TactBreadcrumb, { props: { items } }).get("a")
    expect(link.get(".truncate").text()).toBe("A very long name")
    // The link itself centers its content, so both ends of the name would be cut
    expect(link.classes()).not.toContain("truncate")
  })

  it("marks the current page in the sidebar", () => {
    const current = (item: Record<string, unknown>) =>
      mount(TactSidebarNavItem, { props: { item: { key: "a", label: "A", ...item } as never } })
        .findAll('[aria-current="page"]')
        .map((element) => element.text())
    expect(current({ to: "/a" })).toEqual([])
    expect(current({ to: "/a", active: true })).toEqual(["A"])
    const children = [
      { key: "b", label: "B", to: "/b", active: true },
      { key: "c", label: "C", to: "/c" }
    ]
    expect(current({ children })).toEqual(["B"])
  })

  it("opens a page of the app without loading it again", async () => {
    const links = [
      { label: "Inside", to: "/inside" },
      { label: "Outside", href: "https://a.b" }
    ]
    const wrapper = mount(TactProvider, {
      props: { linkComponent: RouterLink },
      slots: {
        default: () => h(TactNavigationMenu, { label: "Site", groups: [{ label: "More", links }] })
      },
      attachTo: document.body
    })
    await wrapper.get("button").trigger("click")
    await flushPromises()
    expect(wrapper.get("[data-to]").attributes("data-to")).toBe("/inside")
    expect(wrapper.get("[data-to]").text()).toBe("Inside")
    expect(wrapper.get('a[href="https://a.b"]').text()).toBe("Outside")
    wrapper.unmount()
  })
})

describe("Tables, blocks and texts", () => {
  it("makes rows look clickable only when a click does something", () => {
    const row = (props = {}) =>
      mount(TactDataTable, {
        props: {
          columns: [{ key: "a", label: "Дата создания" }],
          rows: [{ _id: 1, a: 1 }],
          ...props
        }
      }).get("tbody tr")
    expect(row().classes()).not.toContain("cursor-pointer")
    expect(row({ onRowClick: () => {} }).classes()).toContain("cursor-pointer")
  })

  it("keeps the height of a block that is not shown yet", async () => {
    let show!: () => void
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
          show = () => callback([{ isIntersecting: true }])
        }
        observe() {}
        disconnect() {}
      }
    )
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(240)
    const wrapper = mount(TactReveal, { slots: { default: "Text" }, attachTo: document.body })
    await flushPromises()
    const style = (wrapper.element as HTMLElement).style
    expect(style.minHeight).toBe("240px")
    show()
    await vi.waitFor(() => expect(style.minHeight).toBe(""))
    wrapper.unmount()
    vi.unstubAllGlobals()
  })

  it("speaks the language of the provider in the theme configurator", () => {
    const wrapper = mount(TactProvider, {
      props: { locale: ru },
      slots: { default: () => h(TactThemeConfigurator, { accent: "#123456" }) }
    })
    expect(wrapper.text()).toContain("Акцентный цвет")
    expect(wrapper.find('button[aria-label="Сбросить"]').exists()).toBe(true)
    expect(wrapper.get('input[type="color"]').attributes("aria-label")).toBe("Выбрать свой цвет")
  })
})
