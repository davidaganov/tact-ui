import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { h } from "vue"
import {
  defineUiKitConfig,
  TactAlert,
  TactButton,
  TactCard,
  TactInput,
  TactProvider,
  TactStatusBadge,
  type UiColor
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
    const wrapper = mount(TactProvider, {
      props: config,
      slots: {
        default: () => [
          h(TactProvider, { components: { Button: { variant: "outline" } } }, () => [
            h(TactButton),
            h(TactButton, { color: "warning", size: "sm", variant: "ghost" }),
            h(TactAlert, { closable: true }),
            h(TactCard)
          ]),
          h(TactButton)
        ]
      }
    })
    const [child, explicit, sibling] = wrapper.findAllComponents(TactButton)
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
    // Ghost reserves the same border width as outline, without inheriting its visible stroke.
    expect(explicit!.classes()).toEqual(expect.arrayContaining(["border", "border-transparent"]))
    expect(child!.classes()).not.toContain("border-transparent")
    expect(sibling!.classes()).toContain("bg-(--tone)")
    expect(wrapper.get("[role=status] button").attributes("aria-label")).toBe(
      ru.messages.common.close
    )
    expect(wrapper.getComponent(TactCard).classes()).not.toContain("p-(--ui-card-padding)")
    await wrapper.setProps({ components: { Button: { color: "info" } } })
    expect(child!.classes()).toContain("[--tone:var(--ui-info)]")
    expect(child!.classes()).toContain("border")
    expect(wrapper.getComponent(TactCard).classes()).toContain("p-(--ui-card-padding)")
  })
  it("applies defaults to wrapped and plain fields, cards and semantic feedback", () => {
    const wrapper = mount(TactProvider, {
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
          h(TactInput),
          h(TactInput, { label: "Name" }),
          h(TactCard),
          h(TactStatusBadge, { label: "Active" }),
          h(TactAlert)
        ]
      }
    })
    expect(wrapper.findAll(".bg-surface-200")).toHaveLength(2)
    expect(wrapper.getComponent(TactCard).classes()).toContain("border")
    expect(wrapper.getComponent(TactStatusBadge).find("span span").exists()).toBe(true)
    expect(wrapper.getComponent(TactAlert).classes()).toEqual(
      expect.arrayContaining(["bg-(--tone)", "[--tone:var(--ui-warning)]"])
    )
  })

  it("announces only danger alerts as urgent", () => {
    const roleOf = (color?: UiColor) => mount(TactAlert, { props: { color } }).attributes("role")
    expect(roleOf("danger")).toBe("alert")
    const calm: (UiColor | undefined)[] = [undefined, "info", "success", "warning"]
    expect(calm.map(roleOf)).toEqual(Array(4).fill("status"))
  })
})
