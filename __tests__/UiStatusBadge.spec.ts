import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { TactStatusBadge } from "../src"

describe("TactStatusBadge", () => {
  it("renders label with whitespace-nowrap", () => {
    const wrapper = mount(TactStatusBadge, {
      props: {
        color: "warning",
        label: "Pending"
      }
    })

    expect(wrapper.text()).toContain("Pending")
    expect(wrapper.find("span.inline-flex").classes()).toContain("whitespace-nowrap")
  })

  it("applies success color classes", () => {
    const wrapper = mount(TactStatusBadge, {
      props: {
        color: "success",
        label: "Active"
      }
    })

    expect(wrapper.find("span.inline-flex").classes()).toContain("[--soft:var(--ui-success-light)]")
  })

  it("applies unified control size classes", () => {
    const xxs = mount(TactStatusBadge, {
      props: {
        color: "neutral",
        label: "Draft",
        size: "xxs"
      }
    })
    const sm = mount(TactStatusBadge, {
      props: {
        color: "neutral",
        label: "Draft",
        size: "sm"
      }
    })

    expect(xxs.find("span.inline-flex").classes()).toContain("h-(--ui-control-h-xxs)")
    expect(xxs.find("span.inline-flex").classes()).toContain("text-[10px]")
    expect(sm.find("span.inline-flex").classes()).toContain("h-(--ui-control-h-sm)")
  })
})
