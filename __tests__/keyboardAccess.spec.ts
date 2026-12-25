import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { defineComponent, h, ref } from "vue"
import { MoreVertical } from "@lucide/vue"
import {
  TactCollapse,
  TactCommandPalette,
  TactDataTable,
  TactDropdown,
  TactIcon,
  TactResourceCard,
  TactSidebar,
  TactSidebarNavGroup,
  TactSidebarNavItem,
  TactSwitch,
  TactTabStrip
} from "../src"

const press = (target: Element, key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(event)
  return event
}

afterEach(() => {
  document.body.innerHTML = ""
})

describe("TactResourceCard", () => {
  const footer = "<button>Delete</button><input />"

  it.each([
    ["link", { to: "/cars" }, "a[href='/cars']"],
    ["button", { clickable: true }, "button.resource-card__action"]
  ])("is a native %s next to the controls of its slots", async (_name, props, selector) => {
    const wrapper = mount(TactResourceCard, {
      props: { title: "Cars", description: "All cars", ...props },
      slots: { footer }
    })
    const action = wrapper.get(selector)
    expect(action.text()).toBe("Cars")
    expect(action.element.closest("h3")).not.toBeNull()
    expect(action.find("button, input").exists()).toBe(false)

    await wrapper.get("input").trigger("click")
    expect(wrapper.emitted("click")).toBeUndefined()
    await action.trigger("click")
    expect(wrapper.emitted("click")).toHaveLength(1)
  })

  it("has no action when it is not interactive", () => {
    const wrapper = mount(TactResourceCard, { props: { title: "Cars" } })
    expect(wrapper.find("a, button").exists()).toBe(false)
    expect(wrapper.get("h3").text()).toBe("Cars")
  })
})

describe("collapsed content", () => {
  const child = { key: "a", label: "A" }

  it.each([
    ["TactCollapse", () => mount(TactCollapse, { props: { summary: "More" } }), "button"],
    [
      "TactSidebarNavGroup",
      () => mount(TactSidebarNavGroup, { props: { label: "Team", count: 1 } }),
      "button"
    ],
    [
      "TactSidebarNavItem",
      () => mount(TactSidebarNavItem, { props: { item: { ...child, children: [child] } } }),
      'button[aria-label="Toggle submenu"]'
    ]
  ])("%s keeps it out of the tab order", async (_name, render, toggle) => {
    const wrapper = render()
    const content = wrapper.get("[inert]").element
    await wrapper.get(toggle).trigger("click")
    expect(content.hasAttribute("inert")).toBe(false)
    await wrapper.get(toggle).trigger("click")
    expect(content.hasAttribute("inert")).toBe(true)
  })

  it("TactSidebar hides its links while it is closed on a small screen", async () => {
    const wrapper = mount(TactSidebar, { props: { open: false } })
    expect(wrapper.get("aside").classes()).toEqual(
      expect.arrayContaining(["invisible", "lg:visible"])
    )
    await wrapper.setProps({ open: true })
    expect(wrapper.get("aside").classes()).not.toContain("invisible")
  })
})

describe("TactTabStrip", () => {
  it("is one tab stop and moves with the arrow, Home and End keys", async () => {
    const value = ref("b")
    const options = ["a", "b", "c"].map((name) => ({ value: name, label: name.toUpperCase() }))
    const wrapper = mount(
      defineComponent({
        components: { TactTabStrip },
        setup: () => ({ value, options }),
        template: `<tact-tab-strip v-model="value" :options="options" />`
      }),
      { attachTo: document.body }
    )
    const tabs = () => wrapper.findAll<HTMLElement>('[role="tab"]')
    const tabindexes = () => tabs().map((tab) => tab.attributes("tabindex"))
    expect(tabindexes()).toEqual(["-1", "0", "-1"])

    tabs()[1]!.element.focus()
    for (const [key, expected] of [
      ["ArrowRight", "c"],
      ["ArrowRight", "a"],
      ["ArrowLeft", "c"],
      ["Home", "a"],
      ["End", "c"]
    ] as const) {
      press(document.activeElement!, key)
      await flushPromises()
      expect(value.value, key).toBe(expected)
      expect(document.activeElement?.textContent?.trim(), key).toBe(expected.toUpperCase())
    }
    expect(tabindexes()).toEqual(["-1", "-1", "0"])
    wrapper.unmount()
  })
})

describe("TactDataTable", () => {
  const columns = [
    { key: "name", label: "Name", sortable: true },
    { key: "id", label: "Id" }
  ]
  const rows = [{ _id: "1", name: "Orbit", id: 1 }]

  it("announces the sort order and sorts from the keyboard", async () => {
    const wrapper = mount(TactDataTable, { props: { columns, rows } })
    const heads = wrapper.findAll("th")
    expect(heads.map((head) => head.attributes("scope"))).toEqual(["col", "col"])
    expect(heads.map((head) => head.attributes("aria-sort"))).toEqual(["none", undefined])
    expect(heads[1]!.find("button").exists()).toBe(false)

    await heads[0]!.get("button").trigger("click")
    expect(wrapper.emitted("update:sort")).toEqual([[{ sortBy: "name", sortDirection: "asc" }]])
    await wrapper.setProps({ sortBy: "name", sortDirection: "desc" })
    expect(heads[0]!.attributes("aria-sort")).toBe("descending")
  })

  it("makes rows focusable only when the parent handles row clicks", () => {
    const plain = mount(TactDataTable, { props: { columns, rows } })
    expect(plain.get("tbody tr").attributes("tabindex")).toBeUndefined()

    const onRowClick = vi.fn()
    const wrapper = mount(TactDataTable, {
      props: { columns, rows, onRowClick },
      slots: { "cell-id": "<button>Edit</button>" }
    })
    const row = wrapper.get("tbody tr")
    expect(row.attributes("tabindex")).toBe("0")
    press(row.get("button").element, "Enter")
    expect(onRowClick).not.toHaveBeenCalled()
    press(row.element, "Enter")
    expect(onRowClick).toHaveBeenCalledExactlyOnceWith(rows[0])
  })
})

describe("TactCommandPalette", () => {
  it("links the input to the active option and keeps Enter for the focused control", async () => {
    const items = ["Cars", "Users"].map((title) => ({ id: title, title, icon: MoreVertical }))
    const labels = {
      title: "Search",
      description: "",
      placeholder: "",
      clear: "Clear",
      noResultsTitle: "",
      noResultsDescription: "",
      hintNavigate: "",
      hintSelect: "",
      hintClose: "",
      itemSingular: "",
      itemPlural: ""
    }
    const wrapper = mount(TactCommandPalette, {
      attachTo: document.body,
      props: {
        open: true,
        query: "a",
        selectedIndex: 1,
        items,
        groupedItems: [{ category: "Go", items: items.map((item, index) => ({ item, index })) }],
        labels
      }
    })
    await flushPromises()
    const input = document.body.querySelector('[role="combobox"]')!
    const active = document.getElementById(input.getAttribute("aria-activedescendant")!)
    expect(active?.textContent).toContain("Users")
    expect(document.getElementById(input.getAttribute("aria-controls")!)?.role).toBe("listbox")

    const clear = document.body.querySelector('button[aria-label="Clear"]')!
    expect(press(clear, "Enter").defaultPrevented).toBe(false)
    press(input, "Enter", { isComposing: true })
    expect(wrapper.emitted("selectCurrent")).toBeUndefined()
    press(input, "Enter")
    expect(wrapper.emitted("selectCurrent")).toHaveLength(1)
    wrapper.unmount()
  })
})

describe("accessible names", () => {
  it("TactSwitch passes aria attributes to the switch and the rest to the wrapper", () => {
    const wrapper = mount(TactSwitch, { attrs: { "aria-label": "Wi-Fi", "data-testid": "wifi" } })
    expect(wrapper.get('[role="switch"]').attributes("aria-label")).toBe("Wi-Fi")
    expect(wrapper.attributes("aria-label")).toBeUndefined()
    expect(wrapper.attributes("data-testid")).toBe("wifi")
  })

  it.each<[string, { ariaLabel?: string }, (() => unknown) | undefined, string | undefined]>([
    ["its own text", {}, () => "Export", undefined],
    ["a generic label for an icon", {}, () => h(TactIcon, { icon: MoreVertical }), "Actions"],
    ["a generic label for the default icon", {}, undefined, "Actions"],
    ["an explicit label", { ariaLabel: "Export menu" }, () => "Export", "Export menu"]
  ])("TactDropdown is named by %s", async (_name, props, trigger, label) => {
    const wrapper = mount(TactDropdown, {
      props: { items: [], ...props },
      slots: trigger ? { trigger } : {}
    })
    await flushPromises()
    expect(wrapper.get("button").attributes("aria-label")).toBe(label)
  })
})
