import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { defineComponent, h, nextTick, ref } from "vue"
import { Check } from "@lucide/vue"
import { TactButton, TactConfirmDialog, TactProvider, TactSidebarNavItem } from "../src"

describe("TactButton", () => {
  it("uses native href for string routes without a router provider", () => {
    const wrapper = mount(TactButton, { props: { to: "/settings" } })
    expect(wrapper.attributes("href")).toBe("/settings")
    expect(wrapper.attributes("to")).toBeUndefined()
  })
  it("renders slot content", () => {
    const wrapper = mount(TactButton, {
      slots: { default: "Save" }
    })

    expect(wrapper.text()).toContain("Save")
  })

  it("emits click when enabled", async () => {
    const wrapper = mount(TactButton, {
      slots: { default: "Click me" }
    })

    await wrapper.trigger("click")

    expect(wrapper.emitted("click")).toHaveLength(1)
  })

  it("does not emit click when disabled", async () => {
    const wrapper = mount(TactButton, {
      props: { disabled: true },
      slots: { default: "Disabled" }
    })

    await wrapper.find("button").trigger("click")

    expect(wrapper.emitted("click")).toBeUndefined()
  })

  it("applies data-testid from attrs", () => {
    const wrapper = mount(TactButton, {
      attrs: { "data-testid": "ui-test-button" },
      slots: { default: "Action" }
    })

    expect(wrapper.find('[data-testid="ui-test-button"]').exists()).toBe(true)
  })

  it("applies variant classes correctly", () => {
    const primary = mount(TactButton, { slots: { default: "Primary" } })
    expect(primary.find("button").classes()).toContain("bg-(--tone)")
    expect(primary.find("button").classes()).toContain("text-(--on)")

    const outline = mount(TactButton, {
      props: { variant: "outline" },
      slots: { default: "Outline" }
    })
    expect(outline.find("button").classes()).toContain("border")
    expect(outline.find("button").classes()).toContain("bg-transparent")
    expect(outline.find("button").classes()).toContain("text-(--ink)")

    const dangerOutline = mount(TactButton, {
      props: { color: "danger", variant: "outline" },
      slots: { default: "Reject" }
    })
    expect(dangerOutline.find("button").classes()).toContain("border")
    expect(dangerOutline.find("button").classes()).toContain("[--tone:var(--ui-danger)]")

    const ghost = mount(TactButton, {
      props: { variant: "ghost" },
      slots: { default: "Ghost" }
    })
    expect(ghost.find("button").classes()).toContain("bg-transparent")

    const danger = mount(TactButton, {
      props: { color: "danger" },
      slots: { default: "Delete" }
    })
    expect(danger.find("button").classes()).toContain("[--tone:var(--ui-danger)]")
  })

  it("applies loading opacity and supports custom button type", () => {
    const wrapper = mount(TactButton, {
      props: { loading: true, type: "submit" },
      slots: { default: "Loading" }
    })

    const btn = wrapper.find("button")
    expect(btn.classes()).toContain("opacity-50")
    expect(btn.attributes("type")).toBe("submit")
  })

  it("renders icon-only button when passed a Component or boolean", () => {
    const DummyIcon = defineComponent({ template: '<svg data-testid="dummy-icon" />' })
    const withComponent = mount(TactButton, {
      props: { icon: DummyIcon, ariaLabel: "Dummy" }
    })
    expect(withComponent.find('[data-testid="dummy-icon"]').exists()).toBe(true)
    expect(withComponent.find("button").classes()).toContain("aspect-square")

    const withLucide = mount(TactButton, {
      props: { icon: Check, ariaLabel: "Confirm" }
    })
    expect(withLucide.find("svg").exists()).toBe(true)

    const withBoolean = mount(TactButton, {
      props: { icon: true, ariaLabel: "Slot icon" },
      slots: { default: "X" }
    })
    expect(withBoolean.find("button").classes()).toContain("aspect-square")
    expect(withBoolean.text()).toBe("X")
  })

  it("renders anchor element when href is provided", () => {
    const wrapper = mount(TactButton, {
      props: { href: "https://example.com" },
      slots: { default: "External" }
    })

    const anchor = wrapper.find("a")
    expect(anchor.exists()).toBe(true)
    expect(anchor.attributes("href")).toBe("https://example.com")
  })

  describe("slot updates from the parent", () => {
    const RouterStub = defineComponent({
      props: { to: { type: [String, Object], default: "" } },
      setup:
        (_, { slots }) =>
        () =>
          h("a", slots.default?.())
    })

    const cases = [
      ["plain button", {}],
      ["button with a tooltip", { title: "Tip" }],
      ["link component", { to: "/x" }],
      ["link component with a tooltip", { to: "/x", title: "Tip" }]
    ] as const

    it.each(cases)("shows new list data under the same key: %s", async (_name, bindings) => {
      const items = ref([{ id: 1, label: "Old" }])
      const wrapper = mount(
        defineComponent({
          components: { TactProvider, TactButton },
          setup: () => ({ items, bindings, RouterStub }),
          template: `<tact-provider :link-component="RouterStub">
            <tact-button v-for="item in items" :key="item.id" v-bind="bindings">{{ item.label }}</tact-button>
          </tact-provider>`
        })
      )
      expect(wrapper.text()).toContain("Old")

      items.value = [{ id: 1, label: "New" }]
      await nextTick()
      expect(wrapper.text()).toContain("New")
      expect(wrapper.text()).not.toContain("Old")
    })

    it.each(cases)("toggles a conditional icon slot: %s", async (_name, bindings) => {
      const busy = ref(false)
      const wrapper = mount(
        defineComponent({
          components: { TactProvider, TactButton },
          setup: () => ({ busy, bindings, RouterStub }),
          template: `<tact-provider :link-component="RouterStub">
            <tact-button v-bind="bindings"><template v-if="busy" #icon-left><i class="busy" /></template>Go</tact-button>
          </tact-provider>`
        })
      )
      expect(wrapper.find(".busy").exists()).toBe(false)

      busy.value = true
      await nextTick()
      expect(wrapper.find(".busy").exists()).toBe(true)

      busy.value = false
      await nextTick()
      expect(wrapper.find(".busy").exists()).toBe(false)
    })

    it("re-renders slots created by a render function", async () => {
      const count = ref(0)
      const wrapper = mount(
        defineComponent({
          setup: () => () => {
            const value = count.value
            return h(TactButton, null, { default: () => `n=${value}` })
          }
        })
      )

      count.value = 5
      await nextTick()
      expect(wrapper.text()).toBe("n=5")
    })

    it("shows the spinner when a confirm dialog starts loading", async () => {
      const wrapper = mount(TactConfirmDialog, {
        attachTo: document.body,
        props: { modelValue: true, title: "Delete?", autoClose: false, loading: false }
      })
      await nextTick()
      expect(document.body.querySelector(".animate-spin")).toBeNull()

      await wrapper.setProps({ loading: true })
      expect(document.body.querySelector(".animate-spin")).not.toBeNull()
      wrapper.unmount()
    })

    it("updates nested sidebar items", async () => {
      const item = (label: string, badge: number) => ({
        key: "team",
        label: "Team",
        children: [{ key: "inbox", label, badge }]
      })
      const wrapper = mount(TactSidebarNavItem, {
        props: { item: item("Inbox", 1), defaultExpanded: true }
      })

      await wrapper.setProps({ item: item("Mail", 7) })
      expect(wrapper.text()).toContain("Mail")
      expect(wrapper.text()).toContain("7")
      expect(wrapper.text()).not.toContain("Inbox")
    })
  })

  it("names an icon-only button after its title", () => {
    const titled = mount(TactButton, { props: { icon: Check, title: "Confirm" } })
    expect(titled.get("button").attributes("aria-label")).toBe("Confirm")

    const explicit = mount(TactButton, {
      props: { icon: Check, title: "Tip", ariaLabel: "Confirm order" }
    })
    expect(explicit.get("button").attributes("aria-label")).toBe("Confirm order")

    const text = mount(TactButton, { props: { title: "Tip" }, slots: { default: "Save" } })
    expect(text.get("button").attributes("aria-label")).toBeUndefined()
  })
})
