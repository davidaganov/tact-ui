import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { h } from "vue"
import {
  AppKitProvider,
  defineUiKitConfig,
  UiAlert,
  UiButton,
  UiCard,
  type UiColor,
  UiInput,
  UiStatusBadge
} from "../src"
import { ru } from "../src/locales"

describe("Appearance defaults", () => {
  it("merges nested defaults per property, preserves locale and reacts to changes", async () => {
    const config = defineUiKitConfig({
      locale: ru,
      components: {
        Button: { color: "danger", size: "lg", variant: "solid" },
        Card: { padding: false }
      }
    })
    const wrapper = mount(AppKitProvider, {
      props: config,
      slots: {
        default: () => [
          h(AppKitProvider, { components: { Button: { variant: "outline" } } }, () => [
            h(UiButton),
            h(UiButton, { color: "warning", size: "sm", variant: "ghost" }),
            h(UiAlert, { closable: true }),
            h(UiCard)
          ]),
          h(UiButton)
        ]
      }
    })
    const [child, explicit, sibling] = wrapper.findAllComponents(UiButton)
    expect(child!.classes()).toEqual(
      expect.arrayContaining(["border", "[--tone:var(--ui-danger)]", "h-(--ui-button-height-lg)"])
    )
    expect(explicit!.classes()).toEqual(
      expect.arrayContaining([
        "bg-transparent",
        "[--tone:var(--ui-warning)]",
        "h-(--ui-button-height-sm)"
      ])
    )
    expect(explicit!.classes()).not.toContain("border")
    expect(sibling!.classes()).toContain("bg-(--tone)")
    expect(wrapper.get("[role=status] button").attributes("aria-label")).toBe(
      ru.messages.common.close
    )
    expect(wrapper.getComponent(UiCard).classes()).not.toContain("p-(--ui-card-padding)")
    await wrapper.setProps({ components: { Button: { color: "info" } } })
    expect(child!.classes()).toContain("[--tone:var(--ui-info)]")
    expect(child!.classes()).toContain("border")
    expect(wrapper.getComponent(UiCard).classes()).toContain("p-(--ui-card-padding)")
  })
  it("applies defaults to wrapped and plain fields, cards and semantic feedback", () => {
    const wrapper = mount(AppKitProvider, {
      props: defineUiKitConfig({
        components: {
          Input: { variant: "filled", size: "sm" },
          Card: { variant: "outlined" },
          StatusBadge: { variant: "dot", color: "success" },
          Alert: { variant: "solid", color: "warning" }
        }
      }),
      slots: {
        default: () => [
          h(UiInput),
          h(UiInput, { label: "Name" }),
          h(UiCard),
          h(UiStatusBadge, { label: "Active" }),
          h(UiAlert)
        ]
      }
    })
    expect(wrapper.findAll(".bg-surface-200")).toHaveLength(2)
    expect(wrapper.getComponent(UiCard).classes()).toContain("border")
    expect(wrapper.getComponent(UiStatusBadge).find("span span").exists()).toBe(true)
    expect(wrapper.getComponent(UiAlert).classes()).toEqual(
      expect.arrayContaining(["bg-(--tone)", "[--tone:var(--ui-warning)]"])
    )
  })

  it("announces only danger alerts as urgent", () => {
    const roleOf = (color?: UiColor) => mount(UiAlert, { props: { color } }).attributes("role")
    expect(roleOf("danger")).toBe("alert")
    const calm: (UiColor | undefined)[] = [undefined, "info", "success", "warning"]
    expect(calm.map(roleOf)).toEqual(Array(4).fill("status"))
  })
})
