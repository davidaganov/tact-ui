import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { UiCard } from "../src"

describe("UiCard", () => {
  it("renders slot content", () => {
    const wrapper = mount(UiCard, {
      slots: { default: "<p>Card content</p>" }
    })

    expect(wrapper.find("p").text()).toBe("Card content")
  })

  it("applies padding classes by default", () => {
    const wrapper = mount(UiCard, {
      slots: { default: "Content" }
    })

    expect(wrapper.classes()).toContain("p-(--ui-card-padding)")
  })

  it("omits padding when padding prop is false", () => {
    const wrapper = mount(UiCard, {
      props: { padding: false },
      slots: { default: "Content" }
    })

    expect(wrapper.classes()).not.toContain("p-(--ui-card-padding)")
    expect(wrapper.classes()).not.toContain("sm:p-(--ui-card-padding-wide)")
  })

  it("uses component tokens for radius and elevation", () => {
    const wrapper = mount(UiCard, {
      slots: { default: "Content" }
    })

    expect(wrapper.classes()).toContain("shrink-0")
    expect(wrapper.classes()).toContain("rounded-(--ui-card-radius)")
    expect(wrapper.classes()).toContain("ui-panel")
  })
})
