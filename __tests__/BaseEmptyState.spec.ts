import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { Database } from "@lucide/vue"
import { BaseEmptyState } from "../src"

describe("BaseEmptyState", () => {
  it("renders title, description, and optional icon", () => {
    const wrapper = mount(BaseEmptyState, {
      props: {
        icon: Database,
        title: "No companies yet",
        description: "Create the first company account to get started."
      }
    })

    expect(wrapper.text()).toContain("No companies yet")
    expect(wrapper.text()).toContain("Create the first company account to get started.")
    expect(wrapper.find("svg").exists()).toBe(true)
  })

  it("renders action slot when provided", () => {
    const wrapper = mount(BaseEmptyState, {
      props: {
        title: "Empty"
      },
      slots: {
        action: '<button type="button">Add item</button>'
      }
    })

    expect(wrapper.find("button").exists()).toBe(true)
  })
})
