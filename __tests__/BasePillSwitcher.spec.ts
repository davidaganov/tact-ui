import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { h } from "vue"
import { TactPillSwitcher, TactProvider } from "../src"
import { ru } from "../src/locales"

describe("TactPillSwitcher", () => {
  it("switches active item and emits enable/delete events in editor mode", async () => {
    const wrapper = mount(TactProvider, {
      props: { locale: ru },
      slots: {
        default: () =>
          h(TactPillSwitcher, {
            modelValue: "archived",
            items: ["production", "staging", "archived"],
            variant: "editor",
            availableItems: ["production", "staging", "archived"],
            publishedItems: ["production"],
            modifiedItems: ["staging"],
            mutedItems: ["archived"],
            lockedItem: "production",
            canToggleItem: true,
            enableLabel: "Enable item",
            deleteLabel: "Delete item"
          })
      }
    })

    const switcher = wrapper.findComponent(TactPillSwitcher)
    const enableBtn = wrapper.find('button[aria-label="Enable item"]')
    const deleteBtn = wrapper.find('button[aria-label="Delete item"]')

    expect(enableBtn.exists()).toBe(true)
    expect(deleteBtn.exists()).toBe(true)

    await enableBtn.trigger("click")
    await deleteBtn.trigger("click")

    expect(switcher.emitted("enable-item")).toEqual([["archived"]])
    expect(switcher.emitted("delete-item")).toEqual([["archived"]])
  })

  it("toggles selectedItems in selection mode", async () => {
    const wrapper = mount(TactPillSwitcher, {
      props: {
        modelValue: "web",
        items: ["web", "ios", "android"],
        variant: "editor",
        selectionMode: true,
        selectedItems: ["ios"]
      }
    })

    const androidPill = wrapper.findAll("button").find((btn) => btn.text().trim() === "android")
    expect(androidPill).toBeDefined()
    await androidPill!.trigger("click")

    expect(wrapper.emitted("update:selectedItems")).toEqual([[["ios", "android"]]])
  })
})
