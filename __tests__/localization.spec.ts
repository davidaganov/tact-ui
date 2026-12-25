import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it } from "vitest"
import { type Component, h } from "vue"
import {
  TactAvatar,
  TactBreadcrumb,
  TactColorPicker,
  TactDrawer,
  TactDropdown,
  TactPillSwitcher,
  TactPinInput,
  TactProvider,
  TactRange,
  TactSearchField,
  TactSidebarNavGroup,
  TactSidebarNavItem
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
    ["TactBreadcrumb", TactBreadcrumb, { items: [{ label: "А" }] }, [common.breadcrumb]],
    ["TactDrawer", TactDrawer, { modelValue: true }, [common.panel, common.close]],
    [
      "TactPillSwitcher",
      TactPillSwitcher,
      { modelValue: "a", items: ["a"], mutedItems: ["a"], canToggleItem: true },
      [common.enable]
    ],
    ["TactSearchField", TactSearchField, { modelValue: "а" }, [common.search, common.clear]],
    [
      "TactSidebarNavGroup",
      TactSidebarNavGroup,
      { label: "А", count: 9, hiddenCount: 4, open: true },
      [common.filter, common.showMore]
    ],
    [
      "TactSidebarNavItem",
      TactSidebarNavItem,
      { item: { ...item, children: [item] } },
      [common.toggleSubmenu]
    ],
    ["TactAvatar", TactAvatar, { src: "/a.png" }, [avatar.alt, avatar.change]],
    ["TactDropdown", TactDropdown, { items }, [common.actions]],
    ["TactPinInput", TactPinInput, { length: 4 }, ["Цифра 1 из 4"]],
    [
      "TactRange",
      TactRange,
      { mode: "range", label: "Цена", min: 0, max: 9, modelValue: [1, 5] },
      [`Цена ${common.min}`, `Цена ${common.max}`]
    ]
  ])("%s follows the locale", async (_name, component, props, labels) => {
    const wrapper = mount(TactProvider, {
      attachTo: document.body,
      props: { locale: ru },
      slots: { default: () => h(component, props) }
    })
    await flushPromises()
    for (const label of labels) expect(document.body.innerHTML).toContain(label)
    wrapper.unmount()
  })

  it("TactColorPicker names its HEX field in the current language", async () => {
    const wrapper = mount(TactProvider, {
      attachTo: document.body,
      props: { locale: ru },
      slots: { default: () => h(TactColorPicker) }
    })
    await wrapper.get("button").trigger("click")
    await flushPromises()
    expect(document.body.querySelector(`input[aria-label="${common.hexColor}"]`)).not.toBeNull()
    wrapper.unmount()
  })
})
