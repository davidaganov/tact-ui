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

    expect(wrapper.classes()).toContain("p-4")
  })

  it("omits padding when padding prop is false", () => {
    const wrapper = mount(UiCard, {
      props: { padding: false },
      slots: { default: "Content" }
    })

    expect(wrapper.classes()).not.toContain("p-4")
    expect(wrapper.classes()).not.toContain("sm:p-6")
  })

  it("always has shrink-0, border and rounded-xl classes", () => {
    const wrapper = mount(UiCard, {
      slots: { default: "Content" }
    })

    expect(wrapper.classes()).toContain("shrink-0")
    expect(wrapper.classes()).toContain("rounded-xl")
    expect(wrapper.classes()).toContain("border")
  })
})
