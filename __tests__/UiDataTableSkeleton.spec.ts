import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { UiDataTableSkeleton } from "../src"

describe("UiDataTableSkeleton", () => {
  it("renders configured rows, cols, avatar, and mobileBreakpoint", () => {
    const wrapper = mount(UiDataTableSkeleton, {
      props: {
        rows: 3,
        cols: 4,
        hasAvatar: true,
        mobileBreakpoint: "md"
      }
    })

    const desktop = wrapper.find(".hidden.md\\:block")
    const mobile = wrapper.find(".block.md\\:hidden")
    expect(desktop.exists()).toBe(true)
    expect(mobile.exists()).toBe(true)
    expect(desktop.findAll(".skeleton-shimmer")).toHaveLength(3 * (4 + 1))
  })
})
