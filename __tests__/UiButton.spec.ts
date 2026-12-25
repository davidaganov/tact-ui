import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { defineComponent } from "vue"
import { Check } from "@lucide/vue"
import { UiButton } from "../src"

describe("UiButton", () => {
  it("uses native href for string routes without a router provider", () => {
    const wrapper = mount(UiButton, { props: { to: "/settings" } })
    expect(wrapper.attributes("href")).toBe("/settings")
    expect(wrapper.attributes("to")).toBeUndefined()
  })
  it("renders slot content", () => {
    const wrapper = mount(UiButton, {
      slots: { default: "Save" }
    })

    expect(wrapper.text()).toContain("Save")
  })

  it("emits click when enabled", async () => {
    const wrapper = mount(UiButton, {
      slots: { default: "Click me" }
    })

    await wrapper.trigger("click")

    expect(wrapper.emitted("click")).toHaveLength(1)
  })

  it("does not emit click when disabled", async () => {
    const wrapper = mount(UiButton, {
      props: { disabled: true },
      slots: { default: "Disabled" }
    })

    await wrapper.find("button").trigger("click")

    expect(wrapper.emitted("click")).toBeUndefined()
  })

  it("applies data-testid from attrs", () => {
    const wrapper = mount(UiButton, {
      attrs: { "data-testid": "ui-test-button" },
      slots: { default: "Action" }
    })

    expect(wrapper.find('[data-testid="ui-test-button"]').exists()).toBe(true)
  })

  it("applies variant classes correctly", () => {
    const primary = mount(UiButton, { slots: { default: "Primary" } })
    expect(primary.find("button").classes()).toContain("bg-(--tone)")
    expect(primary.find("button").classes()).toContain("text-(--on)")

    const outline = mount(UiButton, {
      props: { variant: "outline" },
      slots: { default: "Outline" }
    })
    expect(outline.find("button").classes()).toContain("border")
    expect(outline.find("button").classes()).toContain("bg-transparent")
    expect(outline.find("button").classes()).toContain("text-(--ink)")

    const dangerOutline = mount(UiButton, {
      props: { color: "danger", variant: "outline" },
      slots: { default: "Reject" }
    })
    expect(dangerOutline.find("button").classes()).toContain("border")
    expect(dangerOutline.find("button").classes()).toContain("[--tone:var(--ui-danger)]")

    const ghost = mount(UiButton, {
      props: { variant: "ghost" },
      slots: { default: "Ghost" }
    })
    expect(ghost.find("button").classes()).toContain("bg-transparent")

    const danger = mount(UiButton, {
      props: { color: "danger" },
      slots: { default: "Delete" }
    })
    expect(danger.find("button").classes()).toContain("[--tone:var(--ui-danger)]")
  })

  it("applies loading opacity and supports custom button type", () => {
    const wrapper = mount(UiButton, {
      props: { loading: true, type: "submit" },
      slots: { default: "Loading" }
    })

    const btn = wrapper.find("button")
    expect(btn.classes()).toContain("opacity-50")
    expect(btn.attributes("type")).toBe("submit")
  })

  it("renders icon-only button when passed a Component or boolean", () => {
    const DummyIcon = defineComponent({ template: '<svg data-testid="dummy-icon" />' })
    const withComponent = mount(UiButton, {
      props: { icon: DummyIcon, ariaLabel: "Dummy" }
    })
    expect(withComponent.find('[data-testid="dummy-icon"]').exists()).toBe(true)
    expect(withComponent.find("button").classes()).toContain("aspect-square")

    const withLucide = mount(UiButton, {
      props: { icon: Check, ariaLabel: "Confirm" }
    })
    expect(withLucide.find("svg").exists()).toBe(true)

    const withBoolean = mount(UiButton, {
      props: { icon: true, ariaLabel: "Slot icon" },
      slots: { default: "X" }
    })
    expect(withBoolean.find("button").classes()).toContain("aspect-square")
    expect(withBoolean.text()).toBe("X")
  })

  it("renders anchor element when href is provided", () => {
    const wrapper = mount(UiButton, {
      props: { href: "https://example.com" },
      slots: { default: "External" }
    })

    const anchor = wrapper.find("a")
    expect(anchor.exists()).toBe(true)
    expect(anchor.attributes("href")).toBe("https://example.com")
  })
})
