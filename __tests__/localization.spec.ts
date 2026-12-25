import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it } from "vitest"
import { type Component, h } from "vue"
import {
  AppKitProvider,
  BaseBreadcrumb,
  BaseDrawer,
  BasePillSwitcher,
  BaseSearchField,
  BaseSidebarNavGroup,
  BaseSidebarNavItem,
  UiAvatar,
  UiColorPicker,
  UiDropdown,
  UiPinInput,
  UiRange
} from "../src"
import { ru } from "../src/locales"

const { common, avatar } = ru.messages
const items = [{ value: "a", label: "А" }]
const item = { key: "a", label: "А" }

afterEach(() => {
  document.body.innerHTML = ""
})

describe("built-in labels", () => {
  it.each<[string, Component, Record<string, unknown>, string[]]>([
    ["BaseBreadcrumb", BaseBreadcrumb, { items: [{ label: "А" }] }, [common.breadcrumb]],
    ["BaseDrawer", BaseDrawer, { modelValue: true }, [common.panel, common.close]],
    [
      "BasePillSwitcher",
      BasePillSwitcher,
      { modelValue: "a", items: ["a"], mutedItems: ["a"], canToggleItem: true },
      [common.enable]
    ],
    ["BaseSearchField", BaseSearchField, { modelValue: "а" }, [common.search, common.clear]],
    [
      "BaseSidebarNavGroup",
      BaseSidebarNavGroup,
      { label: "А", count: 9, hiddenCount: 4, open: true },
      [common.filter, common.showMore]
    ],
    [
      "BaseSidebarNavItem",
      BaseSidebarNavItem,
      { item: { ...item, children: [item] } },
      [common.toggleSubmenu]
    ],
    ["UiAvatar", UiAvatar, { src: "/a.png" }, [avatar.alt, avatar.change]],
    ["UiDropdown", UiDropdown, { items }, [common.actions]],
    ["UiPinInput", UiPinInput, { length: 4 }, ["Цифра 1 из 4"]],
    [
      "UiRange",
      UiRange,
      { mode: "range", label: "Цена", min: 0, max: 9, modelValue: [1, 5] },
      [`Цена ${common.min}`, `Цена ${common.max}`]
    ]
  ])("%s follows the locale", async (_name, component, props, labels) => {
    const wrapper = mount(AppKitProvider, {
      attachTo: document.body,
      props: { locale: ru },
      slots: { default: () => h(component, props) }
    })
    await flushPromises()
    for (const label of labels) expect(document.body.innerHTML).toContain(label)
    wrapper.unmount()
  })

  it("UiColorPicker names its HEX field in the current language", async () => {
    const wrapper = mount(AppKitProvider, {
      attachTo: document.body,
      props: { locale: ru },
      slots: { default: () => h(UiColorPicker) }
    })
    await wrapper.get("button").trigger("click")
    await flushPromises()
    expect(document.body.querySelector(`input[aria-label="${common.hexColor}"]`)).not.toBeNull()
    wrapper.unmount()
  })
})
