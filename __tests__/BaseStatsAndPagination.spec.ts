import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { h } from "vue"
import { Activity, Check } from "@lucide/vue"
import {
  AppKitProvider,
  BasePagination,
  BaseStatGroup,
  BaseStatWidget,
  type StatGroupItem
} from "../src"
import { ru } from "../src/locales"

describe("BaseStatWidget & BaseStatGroup", () => {
  it("renders BaseStatWidget loading and static states cleanly", async () => {
    const wrapper = mount(BaseStatWidget, {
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

    const group = mount(BaseStatGroup, {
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

describe("BasePagination", () => {
  it("formats localized range and emits next/prev page updates", async () => {
    const wrapper = mount(AppKitProvider, {
      props: { locale: ru },
      slots: {
        default: () =>
          h(BasePagination, {
            page: 2,
            pageSize: 10,
            total: 25
          })
      }
    })

    expect(wrapper.text()).toContain("Показано 11–20 из 25")

    const pagination = wrapper.findComponent(BasePagination)
    const buttons = pagination.findAll("button")
    await buttons[0]!.trigger("click")
    await buttons[1]!.trigger("click")

    expect(pagination.emitted("update:page")).toEqual([[1], [3]])
  })

  it("shows localized empty message when total is zero", () => {
    const wrapper = mount(BasePagination, {
      props: {
        page: 1,
        pageSize: 10,
        total: 0
      }
    })

    expect(wrapper.text()).toContain("No results")
    const buttons = wrapper.findAll("button")
    expect(buttons[0]!.attributes("disabled")).toBeDefined()
    expect(buttons[1]!.attributes("disabled")).toBeDefined()
  })

  it("leads back to the last page when the current one no longer exists", async () => {
    const wrapper = mount(BasePagination, { props: { page: 7, pageSize: 10, total: 25 } })
    expect(wrapper.text()).toContain("No results")

    const [previous, next] = wrapper.findAll("button")
    expect(next!.attributes("disabled")).toBeDefined()
    await previous!.trigger("click")
    expect(wrapper.emitted("update:page")).toEqual([[3]])
  })
})
