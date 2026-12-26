import { mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import { defineComponent, h, nextTick } from "vue"
import {
  TactActionSheet,
  TactAppShell,
  TactCard,
  TactListGroup,
  TactListItem,
  TactProvider,
  TactSelect
} from "../src"
import { ru } from "../src/locales"

describe("mobile & native primitives", () => {
  it("renders TactListGroup and TactListItem with interactive main action and sibling trailing buttons", async () => {
    const clicked: string[] = []
    const wrapper = mount(TactListGroup, {
      props: { title: "Chats", description: "Synced locally" },
      slots: {
        default: () => [
          h(
            TactListItem,
            {
              title: "Design Team",
              description: "1,240 messages",
              interactive: true,
              onClick: () => clicked.push("row")
            },
            {
              trailing: () =>
                h("button", { type: "button", onClick: () => clicked.push("more") }, "More")
            }
          ),
          h(TactListItem, { title: "Locked Chat", interactive: true, disabled: true })
        ]
      }
    })

    expect(wrapper.text()).toContain("Chats")
    expect(wrapper.text()).toContain("Synced locally")
    const buttons = wrapper.findAll("button")
    expect(buttons).toHaveLength(3)
    await buttons[0]!.trigger("click")
    await buttons[1]!.trigger("click")
    await buttons[2]!.trigger("click")
    expect(clicked).toEqual(["row", "more"])
  })

  it("names a TactActionSheet without a title in the language of the app", async () => {
    const wrapper = mount(TactProvider, {
      props: { locale: ru },
      slots: { default: () => h(TactActionSheet, { modelValue: true }) },
      attachTo: document.body
    })
    try {
      await nextTick()
      const sheet = document.querySelector('[role="dialog"]')
      const getText = (attribute: string) =>
        document.getElementById(sheet?.getAttribute(attribute) ?? "")?.textContent?.trim()
      expect(getText("aria-labelledby")).toBe(ru.messages.common.actions)
      expect(getText("aria-describedby")).toBe(ru.messages.common.select)
    } finally {
      wrapper.unmount()
    }
  })

  it("gives a TactListItem link an address with and without a link component", () => {
    const props = { title: "Docs", to: "/docs" }
    expect(mount(TactListItem, { props }).get("a").attributes("href")).toBe("/docs")

    const RouterLink = defineComponent({
      props: { to: { type: String, required: true } },
      template: '<a :href="`/base${to}`"><slot /></a>'
    })
    const wrapper = mount(TactProvider, {
      props: { linkComponent: RouterLink },
      slots: { default: () => h(TactListItem, props) }
    })
    expect(wrapper.get("a").attributes("href")).toBe("/base/docs")
  })

  it.each([
    ["disabled", { href: "/docs" }],
    ["disabled", { to: "/docs" }],
    ["loading", { href: "/docs" }]
  ] as const)("takes the address away from a %s TactListItem link", async (state, address) => {
    const wrapper = mount(TactListItem, { props: { title: "Docs", ...address } })
    expect(wrapper.get("a").attributes("href")).toBe("/docs")

    await wrapper.setProps({ [state]: true })
    const link = wrapper.get('[role="link"]')
    expect(link.attributes("href")).toBeUndefined()
    expect(link.attributes("aria-disabled")).toBe("true")
    await link.trigger("click")
    expect(wrapper.emitted("click")).toBeUndefined()
  })

  it("supports pastel and gradient variants with color roles on TactCard", () => {
    const pastel = mount(TactCard, {
      props: { variant: "pastel", color: "success" },
      slots: { default: () => "Pastel tile" }
    })
    expect(pastel.classes().join(" ")).toContain("bg-(--soft)")
    expect(pastel.classes().join(" ")).toContain("[--tone:var(--ui-success)]")

    const gradient = mount(TactCard, {
      props: { variant: "gradient", color: "coral" },
      slots: { default: () => "Gradient tile" }
    })
    expect(gradient.classes().join(" ")).toContain("text-(--on)")
    expect(gradient.attributes("style")).toContain("--ui-custom-coral")
  })

  it("renders compactLabel and pill trigger in TactSelect", () => {
    const wrapper = mount(TactSelect, {
      props: {
        modelValue: "ru",
        compactLabel: "RU",
        rounded: "pill",
        label: "Language",
        hideLabel: true,
        options: [
          { value: "ru", label: "Русский" },
          { value: "en", label: "English" }
        ]
      }
    })
    const trigger = wrapper.find("button")
    expect(trigger.text()).toContain("RU")
    expect(trigger.classes()).toContain("rounded-full")
  })

  it("respects locked and showClose props on TactActionSheet", async () => {
    const updates: boolean[] = []
    const wrapper = mount(TactProvider, {
      attachTo: document.body,
      slots: {
        default: () =>
          h(
            TactActionSheet,
            {
              modelValue: true,
              title: "Chat actions",
              showClose: true,
              locked: true,
              "onUpdate:modelValue": (v: boolean) => updates.push(v)
            },
            {
              default: () => h("p", "Uploading snapshot...")
            }
          )
      }
    })
    try {
      await nextTick()
      const panel = document.querySelector("[data-ui-modal]")
      expect(panel?.textContent).toContain("Chat actions")
      expect(panel?.textContent).toContain("Uploading snapshot...")
      const closeBtn = panel?.querySelector<HTMLButtonElement>("button[aria-label]")
      expect(closeBtn?.disabled).toBe(true)
      closeBtn?.click()
      await nextTick()
      expect(updates).toEqual([])
    } finally {
      wrapper.unmount()
    }
  })

  it("closes TactActionSheet when dragged down past threshold", async () => {
    const updates: boolean[] = []
    const wrapper = mount(TactProvider, {
      attachTo: document.body,
      slots: {
        default: () =>
          h(TactActionSheet, {
            modelValue: true,
            title: "Drag me",
            "onUpdate:modelValue": (v: boolean) => updates.push(v)
          })
      }
    })
    try {
      await nextTick()
      vi.useFakeTimers()
      const header = document.querySelector("[data-ui-modal] > div")
      expect(header).toBeTruthy()
      header!.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientY: 100 }))
      document.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientY: 220 }))
      document.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientY: 220 }))
      vi.advanceTimersByTime(250)
      await nextTick()
      expect(updates).toEqual([false])
    } finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })

  it("renders TactAppShell mobile variant with centered container and bottom navigation", () => {
    const wrapper = mount(TactAppShell, {
      props: { variant: "mobile" },
      slots: {
        header: () => h("h1", "Recap"),
        default: () => h("div", "Content"),
        navigation: () => h("button", { type: "button" }, "Home")
      }
    })
    expect(wrapper.html()).toContain("max-w-md")
    expect(wrapper.find("nav").classes()).toContain("bottom-0")
    expect(wrapper.find("header").classes()).toContain("sticky")
  })
})
