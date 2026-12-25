import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { h, nextTick } from "vue"
import {
  defineUiKitConfig,
  TactActivityFeed,
  TactAppShell,
  TactAuthForm,
  TactButton,
  TactCard,
  TactDataTable,
  TactDataToolbar,
  TactProvider,
  TactSelect,
  TactSplitLayout,
  type UiParts
} from "../src"

describe("component parts", () => {
  it("merges nested provider defaults per part and lets local utilities win", async () => {
    const outer = defineUiKitConfig({
      components: {
        Card: { ui: { header: "px-4", body: "text-sm", footer: "py-3" } },
        Button: { ui: { label: "font-bold" } }
      }
    })
    const wrapper = mount(TactProvider, {
      props: outer,
      slots: {
        default: () =>
          h(TactProvider, { components: { Card: { ui: { header: "px-8" } } } }, () =>
            h(
              TactCard,
              { ui: { body: "text-lg" } },
              {
                header: () => "Title",
                default: () => h(TactButton, {}, () => "Save"),
                footer: () => "End"
              }
            )
          )
      }
    })
    const card = wrapper.getComponent(TactCard)
    expect(card.get("header").classes()).toContain("px-8")
    expect(card.get("footer").classes()).toContain("py-3")
    expect(card.get(".text-lg").text()).toBe("Save")
    expect(wrapper.get("button span").classes()).toContain("font-bold")
    await wrapper.setProps({ components: { Card: { ui: { footer: "pt-6" } } } })
    expect(card.get("footer").classes()).toContain("pt-6")
  })
  it("styles the real select trigger and option in its portal", async () => {
    const ui: UiParts<"Select"> = {
      trigger: "custom-trigger",
      option: "custom-option",
      content: "custom-content"
    }
    const wrapper = mount(TactSelect, {
      attachTo: document.body,
      props: { ui, options: [{ label: "One", value: "one" }] }
    })
    try {
      expect(wrapper.get("[role=combobox]").classes()).toContain("custom-trigger")
      await wrapper.setProps({ open: true })
      await nextTick()
      expect(document.querySelector(".custom-content .custom-option")?.textContent).toContain("One")
    } finally {
      wrapper.unmount()
    }
  })
  it("styles desktop and mobile table parts", () => {
    const wrapper = mount(TactDataTable, {
      props: {
        rows: [{ _id: "id", name: "Test" }],
        columns: [{ key: "name", label: "Name" }],
        ui: { cell: "custom-cell", mobileRow: "custom-mobile" }
      }
    })
    expect(wrapper.get(".custom-cell").text()).toBe("Test")
    expect(wrapper.get(".custom-mobile").text()).toContain("Test")
  })
})
describe("layouts and blocks", () => {
  it("preserves content and slot overrides when switching shells", async () => {
    const wrapper = mount(TactAppShell, {
      props: { ui: { navigation: "links", main: "view" } },
      slots: { default: "Main", navigation: "Home", aside: "Activity" }
    })
    expect(wrapper.get("nav.links").text()).toBe("Home")
    await wrapper.setProps({ variant: "workspace" })
    expect(wrapper.get(".view").text()).toBe("Main")
    expect(wrapper.get("aside").text()).toBe("Activity")
    const split = mount(TactSplitLayout, { slots: { panel: "Brand", default: "Form" } })
    expect(split.text()).toContain("Brand")
    await split.setProps({ variant: "centered" })
    expect(split.text()).toBe("Form")
  })
  it("emits toolbar edits and supports an empty feed", async () => {
    const toolbar = mount(TactDataToolbar, { props: { modelValue: "", placeholder: "Search" } })
    await toolbar.get("input").setValue("Orbit")
    expect(toolbar.emitted("update:modelValue")).toEqual([["Orbit"]])
    const feed = mount(TactActivityFeed, { props: { items: [] }, slots: { empty: "No events" } })
    expect(feed.text()).toBe("No events")
  })
  it("hands form data to the consumer and blocks duplicate submissions while loading", async () => {
    const wrapper = mount(TactAuthForm, {
      props: { emailLabel: "Email", passwordLabel: "Password", submitLabel: "Continue" }
    })
    await wrapper.get('input[type="email"]').setValue("demo@example.com")
    await wrapper.get('input[type="password"]').setValue("sample")
    await wrapper.get("form").trigger("submit")
    await wrapper.setProps({ loading: true })
    await wrapper.get("form").trigger("submit")
    expect(wrapper.emitted("submit")).toEqual([[{ email: "demo@example.com", password: "sample" }]])
  })
})
