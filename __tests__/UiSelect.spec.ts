import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { h } from "vue"
import { TactProvider, TactSelect, type UiSelectOption } from "../src"
import { ru } from "../src/locales"

describe("TactSelect", () => {
  const options: UiSelectOption[] = [
    { value: "en", label: "English" },
    { value: "tr", label: "Turkish", testId: "turkish-option" }
  ]

  it("uses localized default placeholder from TactProvider", () => {
    const wrapper = mount(TactProvider, {
      props: { locale: ru },
      slots: {
        default: () => h(TactSelect, { options })
      }
    })

    expect(wrapper.find("button").text()).toContain(ru.messages.common.select)
  })

  it("displays selected option label and forwards data-testid & disabled", () => {
    const wrapper = mount(TactSelect, {
      props: { options, modelValue: "tr", disabled: true },
      attrs: { "data-testid": "role-select" }
    })

    const trigger = wrapper.find('[data-testid="role-select"]')
    expect(trigger.exists()).toBe(true)
    expect(trigger.text()).toContain("Turkish")
    expect(trigger.attributes("disabled")).toBeDefined()
  })

  it("keeps the selected label while options are unavailable", () => {
    const wrapper = mount(TactSelect, {
      props: { options: [], modelValue: "tr", selectedLabel: "Turkish" }
    })
    expect(wrapper.get("button").text()).toBe("Turkish")
  })

  it("selects the first filtered option with Enter in the search field", async () => {
    const wrapper = mount(TactSelect, {
      attachTo: document.body,
      props: { options, searchable: true, testId: "language-options" }
    })
    await wrapper.get("button").trigger("keydown", { key: "Enter" })
    await flushPromises()
    const popup = document.body.querySelector('[data-testid="language-options"]')
    const search = popup?.querySelector("input")
    expect(search).not.toBeNull()
    search!.value = "tur"
    search!.dispatchEvent(new Event("input", { bubbles: true }))
    await flushPromises()
    expect(popup?.querySelector('[data-testid="turkish-option"]')?.textContent).toContain("Turkish")
    search!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    await flushPromises()
    expect(wrapper.emitted("update:modelValue")).toEqual([["tr"]])
    wrapper.unmount()
  })

  it("supports an option with an empty value", async () => {
    const wrapper = mount(TactSelect, {
      attachTo: document.body,
      props: { options: [{ value: "", label: "All" }, ...options], testId: "with-empty" }
    })
    expect(wrapper.get("button").text()).toBe("All")

    await wrapper.get("button").trigger("keydown", { key: "Enter" })
    await flushPromises()
    const items = Array.from(document.body.querySelectorAll('[role="option"]'))
    expect(items.map((item) => item.textContent?.trim())).toEqual(["All", "English", "Turkish"])
    expect(items[0]!.getAttribute("data-state")).toBe("checked")

    await wrapper.setProps({ modelValue: "tr" })
    expect(wrapper.get("button").text()).toBe("Turkish")
    items[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    await flushPromises()
    expect(wrapper.emitted("update:modelValue")).toEqual([[""]])
    wrapper.unmount()
  })

  it.each([true, false])("stops Reka UI from focusing a hovered option: %s", async (searchable) => {
    const wrapper = mount(TactSelect, {
      attachTo: document.body,
      props: { options, searchable }
    })
    await wrapper.get("button").trigger("keydown", { key: "Enter" })
    await flushPromises()
    const hover = new PointerEvent("pointermove", { bubbles: true, cancelable: true })
    document.body.querySelector('[role="option"]')!.dispatchEvent(hover)
    expect(hover.defaultPrevented).toBe(searchable)
    wrapper.unmount()
  })

  it.each([
    [false, "listbox"],
    [true, "dialog"]
  ])("with searchable=%s the popup is a %s", async (searchable, role) => {
    const wrapper = mount(TactSelect, {
      attachTo: document.body,
      props: { options, searchable, label: "Language", testId: "popup", minWidth: "240px" }
    })
    await wrapper.get("button").trigger("keydown", { key: "Enter" })
    await flushPromises()
    const popup = document.body.querySelector<HTMLElement>('[data-testid="popup"]')!
    expect(popup.getAttribute("role")).toBe(role)
    expect(popup.style.minWidth).toContain("240px")

    // A listbox may own nothing but options
    const list = popup.closest('[role="listbox"]') ?? popup.querySelector('[role="listbox"]')!
    expect(list.querySelector("input")).toBeNull()
    expect(list.querySelectorAll('[role="option"]')).toHaveLength(2)
    if (searchable) expect(popup.getAttribute("aria-label")).toBe("Language")
    wrapper.unmount()
  })
})
