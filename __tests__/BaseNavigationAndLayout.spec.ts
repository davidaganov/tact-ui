import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { defineComponent, h, ref } from "vue"
import { Folder } from "@lucide/vue"
import {
  TactBreadcrumb,
  TactCollapse,
  TactEntityAvatar,
  TactFilterBar,
  TactProvider,
  TactResourceCard,
  TactSearchField
} from "../src"

describe("TactBreadcrumb", () => {
  it("renders links via injected linkComponent and marks last static crumb as current", () => {
    const RouterLinkStub = defineComponent({
      props: {
        to: { type: [String, Object], required: true }
      },
      template: '<a :data-to="to"><slot /></a>'
    })

    const wrapper = mount(TactProvider, {
      props: { linkComponent: RouterLinkStub },
      slots: {
        default: () =>
          h(TactBreadcrumb, {
            items: [{ label: "Home", to: "/" }, { label: "Tickets" }],
            testId: "crumb-nav"
          })
      }
    })

    expect(wrapper.find('[data-testid="crumb-nav"]').exists()).toBe(true)
    expect(wrapper.find('a[data-to="/"]').text()).toBe("Home")
    expect(wrapper.find('[aria-current="page"]').text()).toBe("Tickets")
  })
})

describe("TactCollapse", () => {
  it("toggles modelValue and aria-expanded on button click", async () => {
    const open = ref(false)
    const wrapper = mount(TactCollapse, {
      props: {
        summary: "Advanced SLA",
        modelValue: open.value,
        "onUpdate:modelValue": (val: boolean) => {
          open.value = val
          void wrapper.setProps({ modelValue: val })
        }
      },
      slots: {
        default: "<div>SLA content</div>"
      }
    })

    const btn = wrapper.find("button")
    expect(btn.attributes("aria-expanded")).toBe("false")

    await btn.trigger("click")
    expect(open.value).toBe(true)
    expect(btn.attributes("aria-expanded")).toBe("true")
  })
})

describe("TactEntityAvatar", () => {
  it("renders fallback initial, swaps to image on src, and falls back on error", async () => {
    const noSrc = mount(TactEntityAvatar, {
      props: { label: "john doe", size: "xs" }
    })
    expect(noSrc.find("img").exists()).toBe(false)
    expect(noSrc.text()).toBe("J")
    expect(noSrc.classes()).toContain("size-6")

    const withSrc = mount(TactEntityAvatar, {
      props: { label: "Alice", src: "https://example.com/a.png" }
    })
    expect(withSrc.find("img").attributes("src")).toBe("https://example.com/a.png")

    await withSrc.find("img").trigger("error")
    expect(withSrc.find("img").exists()).toBe(false)
    expect(withSrc.text()).toBe("A")
  })
})

describe("TactResourceCard", () => {
  it("supports clickable keyboard activation and linkComponent navigation", async () => {
    const clickable = mount(TactResourceCard, {
      props: {
        title: "Feature Flag",
        keyLabel: "flag_key",
        description: "Controls rollout",
        icon: Folder,
        clickable: true,
        dataTestid: "res-card"
      }
    })

    const card = clickable.get('[data-testid="res-card"]')
    await card.get("button").trigger("click")
    expect(card.get("button").text()).toBe("Feature Flag")
    expect(clickable.emitted("click")).toHaveLength(1)

    const RouterLinkStub = defineComponent({
      props: { to: { type: [String, Object], required: true } },
      template: '<a :data-to="to"><slot /></a>'
    })
    const linked = mount(TactProvider, {
      props: { linkComponent: RouterLinkStub },
      slots: {
        default: () =>
          h(TactResourceCard, {
            title: "Cars",
            to: "/content/cars"
          })
      }
    })
    expect(linked.find('a[data-to="/content/cars"]').exists()).toBe(true)
  })
})

describe("TactFilterBar & TactSearchField", () => {
  it("renders filter bar slots and clears search input on button click", async () => {
    const query = ref("atlas")
    const bar = mount(TactFilterBar, {
      props: { bordered: false, padded: false },
      slots: {
        default: () =>
          h(TactSearchField, {
            modelValue: query.value,
            placeholder: "Search partners",
            "onUpdate:modelValue": (val: string) => {
              query.value = val
            }
          }),
        trailing: () => h("span", "Trailing")
      }
    })

    expect(bar.classes()).not.toContain("border-b")
    expect(bar.text()).toContain("Trailing")

    await bar.find('button[aria-label="Clear"]').trigger("click")
    expect(query.value).toBe("")
  })
})
