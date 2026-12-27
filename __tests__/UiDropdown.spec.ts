import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { nextTick } from "vue"
import { Trash2 } from "@lucide/vue"
import { TactDropdown, type UiDropdownItem } from "../src"

describe("TactDropdown", () => {
  const items: UiDropdownItem[] = [
    { value: "group", label: "Group", type: "label" },
    { value: "edit", label: "Edit" },
    { value: "remove", label: "Remove", icon: Trash2, color: "danger", separatorBefore: true }
  ]

  it("renders trigger and respects disabled prop", () => {
    const wrapper = mount(TactDropdown, {
      props: { items, disabled: true }
    })

    const trigger = wrapper.find("button")
    expect(trigger.exists()).toBe(true)
    expect(trigger.attributes("disabled")).toBeDefined()
  })

  it("opens menu portal and emits select on item click", async () => {
    const wrapper = mount(TactDropdown, {
      props: { items, testId: "dropdown-menu" },
      attachTo: document.body
    })

    await wrapper.find("button").trigger("click")
    await nextTick()

    const content = document.body.querySelector('[data-testid="dropdown-menu"]')
    expect(content).not.toBeNull()
    expect(content?.textContent).toContain("Group")
    expect(content?.textContent).toContain("Remove")

    const removeItem = Array.from(content?.querySelectorAll('[role="menuitem"]') ?? []).find((el) =>
      el.textContent?.includes("Remove")
    ) as HTMLElement | undefined
    removeItem?.click()
    await nextTick()

    expect(wrapper.emitted("select")?.[0]).toEqual(["remove"])
    wrapper.unmount()
  })

  it("tells a screen reader which items are checked", async () => {
    const view = [
      { value: "grid", label: "Grid", checked: true },
      { value: "list", label: "List", checked: false }
    ]
    const wrapper = mount(TactDropdown, {
      props: { items: [...view, { value: "sort", label: "Sort", children: view }] },
      attachTo: document.body
    })
    const getItems = (menu: Element) =>
      Array.from(menu.querySelectorAll('[role^="menuitem"]')).map((item) => [
        item.textContent?.trim(),
        item.getAttribute("role"),
        item.getAttribute("aria-checked")
      ])
    const checked = [
      ["Grid", "menuitemcheckbox", "true"],
      ["List", "menuitemcheckbox", "false"]
    ]

    await wrapper.get("button").trigger("click")
    await nextTick()
    const menu = document.querySelector('[role="menu"]')!
    expect(getItems(menu)).toEqual([...checked, ["Sort", "menuitem", null]])

    const submenuTrigger = menu.querySelector('[aria-haspopup="menu"]')!
    submenuTrigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))
    await flushPromises()
    expect(getItems(document.querySelectorAll('[role="menu"]')[1]!)).toEqual(checked)
    wrapper.unmount()
  })
})
