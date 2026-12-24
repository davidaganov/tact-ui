import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { Search } from "@lucide/vue"
import { BaseCommandPalette } from "../src"

describe("BaseCommandPalette", () => {
  it("shows grouped results and forwards selection and keyboard actions", async () => {
    const item = { id: "cars", title: "Find cars", icon: Search }
    const wrapper = mount(BaseCommandPalette, {
      attachTo: document.body,
      props: {
        open: true,
        query: "cars",
        selectedIndex: 0,
        items: [item],
        groupedItems: [{ category: "Navigation", items: [{ item, index: 0 }] }],
        labels: {
          title: "Search",
          description: "Search commands",
          placeholder: "Search",
          clear: "Clear",
          noResultsTitle: "No results",
          noResultsDescription: "Try another search",
          hintNavigate: "Navigate",
          hintSelect: "Select",
          hintClose: "Close",
          itemSingular: "item",
          itemPlural: "items"
        }
      }
    })

    await flushPromises()
    const result = document.body.querySelector<HTMLButtonElement>('[role="option"]')
    expect(result?.querySelector("mark")?.textContent).toBe("cars")
    result?.click()
    expect(wrapper.emitted("select")).toEqual([[item]])

    const input = document.body.querySelector('[role="combobox"]')
    input?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }))
    input?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    expect(wrapper.emitted("navigateDown")).toHaveLength(1)
    expect(wrapper.emitted("selectCurrent")).toHaveLength(1)

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }))
    expect(wrapper.emitted("toggle")).toHaveLength(1)
    await wrapper.setProps({ enabled: false })
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }))
    expect(wrapper.emitted("toggle")).toHaveLength(1)
    wrapper.unmount()
  })
})
