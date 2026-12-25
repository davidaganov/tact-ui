import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { Building2, Layers } from "@lucide/vue"
import {
  TactCard,
  TactDetailHeader,
  TactDetailSection,
  TactPageHeader,
  TactSectionHeader
} from "../src"

describe("Wave 4A headers and sections", () => {
  it("TactPageHeader renders title, subtitle, leading and actions slots", () => {
    const wrapper = mount(TactPageHeader, {
      props: {
        title: "Companies",
        subtitle: "Manage workspace members"
      },
      slots: {
        leading: '<span data-testid="leading">Back</span>',
        actions: '<button type="button">Create</button>'
      }
    })

    expect(wrapper.text()).toContain("Companies")
    expect(wrapper.text()).toContain("Manage workspace members")
    expect(wrapper.find('[data-testid="leading"]').exists()).toBe(true)
    expect(wrapper.find("button").text()).toBe("Create")
  })

  it("TactPageHeader omits subtitle when absent", () => {
    const wrapper = mount(TactPageHeader, {
      props: { title: "Dashboard" }
    })

    expect(wrapper.find("p").exists()).toBe(false)
  })

  it("TactSectionHeader renders icon, title, actions and count", () => {
    const wrapper = mount(TactSectionHeader, {
      props: {
        title: "Collections",
        icon: Layers,
        count: 6
      },
      slots: {
        actions: '<button type="button">Sync</button>'
      }
    })

    expect(wrapper.text()).toContain("Collections")
    expect(wrapper.text()).toContain("6")
    expect(wrapper.find("svg").exists()).toBe(true)
    expect(wrapper.find("button").text()).toBe("Sync")
  })

  it("TactDetailHeader renders leading, badges, meta and actions slots", () => {
    const wrapper = mount(TactDetailHeader, {
      props: {
        title: "Ticket #1024",
        subtitle: "Opened today"
      },
      slots: {
        leading: '<span data-testid="avatar">T</span>',
        badges: '<span data-testid="badge">Open</span>',
        meta: '<span data-testid="meta">Priority: High</span>',
        actions: '<button type="button">Close</button>'
      }
    })

    expect(wrapper.text()).toContain("Ticket #1024")
    expect(wrapper.text()).toContain("Opened today")
    expect(wrapper.find('[data-testid="badge"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="meta"]').exists()).toBe(true)
    expect(wrapper.find("button").text()).toBe("Close")
  })

  it("TactDetailSection supports card=false and action slot", () => {
    const withCard = mount(TactDetailSection, {
      props: {
        title: "Account",
        icon: Building2,
        subtitle: "General info"
      },
      slots: {
        action: '<button type="button">Edit</button>',
        default: '<div data-testid="body">Body</div>'
      }
    })
    expect(withCard.find('[data-testid="body"]').exists()).toBe(true)
    expect(withCard.findComponent(TactCard).exists()).toBe(true)

    const withoutCard = mount(TactDetailSection, {
      props: {
        title: "Raw Section",
        card: false,
        fullHeight: true
      },
      slots: {
        default: '<div data-testid="raw-body">Raw</div>'
      }
    })
    expect(withoutCard.classes()).toContain("h-full")
    expect(withoutCard.findComponent(TactCard).exists()).toBe(false)
  })
})
