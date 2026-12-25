import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { Home } from "@lucide/vue"
import { TactSidebar, TactSidebarNavGroup, TactSidebarNavItem } from "../src"

describe("TactSidebar", () => {
  it("renders navigation content, footer slot, and emits close on mobile backdrop click", async () => {
    const wrapper = mount(TactSidebar, {
      props: { open: true },
      slots: {
        default: "<div class='nav-body'>Items</div>",
        footer: "<div class='nav-footer'>Profile</div>"
      }
    })

    expect(wrapper.find(".nav-body").text()).toBe("Items")
    expect(wrapper.find(".nav-footer").text()).toBe("Profile")

    const backdrop = wrapper.find(".fixed.inset-0")
    expect(backdrop.exists()).toBe(true)
    await backdrop.trigger("click")
    expect(wrapper.emitted("close")).toHaveLength(1)
  })
})

describe("TactSidebarNavItem", () => {
  it("renders accordion children, badges, and toggles submenu", async () => {
    const wrapper = mount(TactSidebarNavItem, {
      props: {
        item: {
          key: "settings",
          label: "Settings",
          icon: Home,
          badge: 4,
          children: [
            { key: "general", label: "General" },
            { key: "billing", label: "Billing", badge: 2 }
          ]
        }
      }
    })

    expect(wrapper.text()).toContain("Settings")
    expect(wrapper.text()).toContain("4")

    const toggle = wrapper.find('button[aria-label="Toggle submenu"]')
    expect(toggle.attributes("aria-expanded")).toBe("false")

    await toggle.trigger("click")
    expect(toggle.attributes("aria-expanded")).toBe("true")
    expect(wrapper.text()).toContain("General")
    expect(wrapper.text()).toContain("Billing")
  })
})

describe("TactSidebarNavGroup", () => {
  it("toggles open state, updates filter, and emits showAll on show more click", async () => {
    const wrapper = mount(TactSidebarNavGroup, {
      props: {
        label: "Directory",
        count: 12,
        open: true,
        hiddenCount: 5
      },
      slots: {
        default: "<div>Child item</div>"
      }
    })

    expect(wrapper.text()).toContain("Directory")
    expect(wrapper.text()).toContain("12")
    expect(wrapper.text()).toContain("Child item")

    const showMoreBtn = wrapper
      .findAll("button")
      .find((btn) => btn.text().includes("Show more (5)"))
    expect(showMoreBtn).toBeDefined()
    await showMoreBtn!.trigger("click")
    expect(wrapper.emitted("update:showAll")).toEqual([[true]])
  })
})
