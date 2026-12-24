import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { UiStatusBadge } from "../src"

describe("UiStatusBadge", () => {
  it("renders label with whitespace-nowrap", () => {
    const wrapper = mount(UiStatusBadge, {
      props: {
        variant: "warning",
        label: "Pending"
      }
    })

    expect(wrapper.text()).toContain("Pending")
    expect(wrapper.find("span.inline-flex").classes()).toContain("whitespace-nowrap")
  })

  it("applies success variant classes", () => {
    const wrapper = mount(UiStatusBadge, {
      props: {
        variant: "success",
        label: "Active"
      }
    })

    expect(wrapper.find("span.inline-flex").classes()).toContain("bg-success-light")
  })

  it("applies smaller size classes", () => {
    const wrapper = mount(UiStatusBadge, {
      props: {
        variant: "neutral",
        label: "Draft",
        size: "sm"
      }
    })

    expect(wrapper.find("span.inline-flex").classes()).toContain("text-[10px]")
  })
})
