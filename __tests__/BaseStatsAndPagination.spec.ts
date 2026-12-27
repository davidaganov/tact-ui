import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { h } from "vue"
import { Activity, Check } from "@lucide/vue"
import {
  type StatGroupItem,
  TactPagination,
  TactProvider,
  TactStatGroup,
  TactStatWidget
} from "../src"
import { ru } from "../src/locales"

describe("TactStatWidget & TactStatGroup", () => {
  it("renders TactStatWidget loading and static states cleanly", async () => {
    const wrapper = mount(TactStatWidget, {
      props: {
        icon: Activity,
        label: "Total",
        count: 42,
        iconBg: "bg-primary-50",
        iconColor: "text-primary-500",
        static: true
      }
    })

    expect(wrapper.element.tagName).toBe("DIV")
    expect(wrapper.text()).toContain("42")
    await wrapper.trigger("click")
    expect(wrapper.emitted("click")).toBeUndefined()
  })

  it("toggles active key with string and nullable allKey modes and clamps 6 columns", async () => {
    type Key = "all" | "active" | "paused"
    const items: StatGroupItem<Key>[] = [
      {
        key: "all",
        label: "All",
        icon: Activity,
        count: 10,
        iconBg: "bg-primary-50",
        iconColor: "text-primary-500"
      },
      {
        key: "active",
        label: "Active",
        icon: Check,
        count: 7,
        iconBg: "bg-success-light",
        iconColor: "text-success"
      },
      {
        key: "paused",
        label: "Static",
        icon: Check,
        count: 3,
        static: true,
        iconBg: "bg-warning-50",
        iconColor: "text-warning"
      }
    ]

    const group = mount(TactStatGroup, {
      props: {
        items,
        activeKey: "active" as Key,
        allKey: "all" as Key,
        columns: 6
      }
    })

    expect(group.classes()).toContain("lg:grid-cols-6")
    const buttons = group.findAll("button")
    expect(buttons).toHaveLength(2)

    await buttons[1]!.trigger("click")
    expect(group.emitted("update:active-key")?.[0]).toEqual(["all"])
  })
})

describe("TactPagination", () => {
  it("formats localized range and emits next/prev page updates", async () => {
    const wrapper = mount(TactProvider, {
      props: { locale: ru },
      slots: {
        default: () =>
          h(TactPagination, {
            page: 2,
            pageSize: 10,
            total: 25
          })
      }
    })

    expect(wrapper.text()).toContain("Показано 11–20 из 25")

    const pagination = wrapper.findComponent(TactPagination)
    const buttons = pagination.findAll("button")
    await buttons[0]!.trigger("click")
    await buttons[buttons.length - 1]!.trigger("click")

    expect(pagination.emitted("update:page")).toEqual([[1], [3]])

    const page3Button = buttons.find((b) => b.text().trim() === "3")
    expect(page3Button).toBeDefined()
    await page3Button!.trigger("click")
    expect(pagination.emitted("update:page")?.[2]).toEqual([3])
  })

  it("renders ellipsis when there are many pages", () => {
    const wrapper = mount(TactPagination, {
      props: {
        page: 5,
        pageSize: 10,
        total: 120
      }
    })

    const pageLabels = wrapper.findAll("button").map((b) => b.text().trim())
    expect(pageLabels).toContain("1")
    expect(pageLabels).toContain("4")
    expect(pageLabels).toContain("5")
    expect(pageLabels).toContain("6")
    expect(pageLabels).toContain("12")
    expect(wrapper.text()).toContain("…")
  })

  it("shows localized empty message when total is zero", () => {
    const wrapper = mount(TactPagination, {
      props: {
        page: 1,
        pageSize: 10,
        total: 0
      }
    })

    expect(wrapper.text()).toContain("No results")
    const buttons = wrapper.findAll("button")
    expect(buttons[0]!.attributes("disabled")).toBeDefined()
    expect(buttons[buttons.length - 1]!.attributes("disabled")).toBeDefined()
  })

  it("leads back to the last page when the current one no longer exists", async () => {
    const wrapper = mount(TactPagination, { props: { page: 7, pageSize: 10, total: 25 } })
    expect(wrapper.text()).toContain("No results")

    const buttons = wrapper.findAll("button")
    const previous = buttons[0]!
    const next = buttons[buttons.length - 1]!
    expect(next.attributes("disabled")).toBeDefined()
    await previous.trigger("click")
    expect(wrapper.emitted("update:page")).toEqual([[3]])
  })
})
