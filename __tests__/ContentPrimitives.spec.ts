import { mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { h, nextTick } from "vue"
import { TactCodePreview, TactTableOfContents } from "../src"

afterEach(() => {
  document.body.innerHTML = ""
})

describe("TactCodePreview", () => {
  it("shows the beginning of the code until it is expanded", async () => {
    const wrapper = mount(TactCodePreview, {
      props: {
        "onUpdate:expanded": (expanded: boolean) => wrapper.setProps({ expanded })
      },
      slots: {
        default: ({ expanded }) => h("pre", expanded ? "all" : "beginning"),
        actions: ({ expanded }) =>
          h(
            "button",
            { onClick: () => wrapper.setProps({ expanded: !expanded }) },
            expanded ? "Collapse" : "Expand"
          )
      }
    })
    expect(wrapper.get("pre").text()).toBe("beginning")
    expect(wrapper.find('[aria-hidden="true"]').exists()).toBe(true)

    await wrapper.get("button").trigger("click")
    expect(wrapper.get("pre").text()).toBe("all")
    expect(wrapper.get("button").text()).toBe("Collapse")
    expect(wrapper.find('[aria-hidden="true"]').exists()).toBe(false)
  })
})

describe("TactTableOfContents", () => {
  const items = [
    { id: "one", label: "One" },
    { id: "two", label: "Two", depth: 1 },
    { id: "Часть 3", label: "Three" }
  ]

  // The positions of the headings, which the test environment does not calculate
  const scrollTo = async (tops: number[]) => {
    items.forEach(({ id }, index) => {
      vi.spyOn(document.getElementById(id)!, "getBoundingClientRect").mockReturnValue({
        top: tops[index]
      } as DOMRect)
    })
    window.dispatchEvent(new Event("scroll"))
    await new Promise((resolve) => requestAnimationFrame(resolve))
    await nextTick()
  }
  const mountContents = (offset?: number) => {
    document.body.innerHTML = items.map(({ id }) => `<h2 id="${id}"></h2>`).join("")
    return mount(TactTableOfContents, {
      props: { items, label: "On this page", offset },
      attachTo: document.body
    })
  }

  it("marks the section that is being read", async () => {
    const wrapper = mountContents()
    const getCurrent = () => wrapper.findAll('[aria-current="location"]').map((link) => link.text())

    await scrollTo([0, 600, 1400])
    expect(getCurrent()).toEqual(["One"])
    await scrollTo([-700, -100, 700])
    expect(getCurrent()).toEqual(["Two"])
    await scrollTo([-1700, -1100, -300])
    expect(getCurrent()).toEqual(["Three"])
    // Everything is below the screen, for example under a tall header
    await scrollTo([2000, 2600, 3400])
    expect(getCurrent()).toEqual(["One"])
    wrapper.unmount()
  })

  it("counts a section from the bottom of a fixed header", async () => {
    const wrapper = mountContents(80)
    await scrollTo([-600, 60, 900])
    expect(wrapper.get('[aria-current="location"]').text()).toBe("Two")
    await scrollTo([-560, 100, 940])
    expect(wrapper.get('[aria-current="location"]').text()).toBe("One")
    wrapper.unmount()
  })

  it("is a named list of links to the headings", () => {
    const wrapper = mountContents()
    expect(wrapper.get("nav").attributes("aria-label")).toBe("On this page")
    const targets = wrapper
      .findAll("a")
      .map((link) => decodeURIComponent(link.attributes("href")!.slice(1)))
    expect(targets).toEqual(items.map(({ id }) => id))
    wrapper.unmount()
  })
})
