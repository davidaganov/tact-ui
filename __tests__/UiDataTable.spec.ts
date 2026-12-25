import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { h } from "vue"
import { type TableColumn, TactDataTable, TactProvider } from "../src"
import { ru } from "../src/locales"

interface SampleRow {
  _id: string
  name: string
  count: number
}

const columns: TableColumn[] = [
  { key: "name", label: "Name", sortable: true },
  { key: "count", label: "Count", align: "right" }
]

const rows: SampleRow[] = [
  { _id: "1", name: "Alpha", count: 10 },
  { _id: "2", name: "Beta", count: 25 }
]

describe("TactDataTable", () => {
  it("renders columns, rows, and custom cell slots", () => {
    const wrapper = mount(TactDataTable, {
      props: { columns, rows },
      slots: {
        "cell-count": ({ value }: { value: unknown }) => `Total: ${String(value)}`
      }
    })

    expect(wrapper.findAll("th").map((el) => el.text())).toEqual(["Name", "Count"])
    expect(wrapper.text()).toContain("Alpha")
    expect(wrapper.text()).toContain("Total: 25")
  })

  it("emits row-click when desktopClickable is true and ignores when false", async () => {
    const clickable = mount(TactDataTable, {
      props: { columns, rows, desktopClickable: true }
    })

    await clickable.find("tbody tr").trigger("click")
    expect(clickable.emitted("row-click")?.[0]).toEqual([rows[0]])

    const nonClickable = mount(TactDataTable, {
      props: { columns, rows, desktopClickable: false }
    })

    await nonClickable.find("tbody tr").trigger("click")
    expect(nonClickable.emitted("row-click")).toBeUndefined()
  })

  it("cycles sort direction asc -> desc on sortable column click", async () => {
    const wrapper = mount(TactDataTable, {
      props: { columns, rows, sortBy: "name", sortDirection: "asc" }
    })

    await wrapper.find("th").trigger("click")
    expect(wrapper.emitted("update:sort")?.[0]).toEqual([{ sortBy: "name", sortDirection: "desc" }])

    await wrapper.setProps({ sortDirection: "desc" })
    await wrapper.find("th").trigger("click")
    expect(wrapper.emitted("update:sort")?.[1]).toEqual([{ sortBy: "name", sortDirection: "asc" }])
  })

  it("renders skeleton rows when loading is true", () => {
    const wrapper = mount(TactDataTable, {
      props: { columns, rows, loading: true, skeletonRows: 3 }
    })

    expect(wrapper.findAll("tbody tr")).toHaveLength(3)
    expect(wrapper.findAll(".skeleton-shimmer").length).toBeGreaterThan(0)
  })

  it("renders localized empty state and custom empty-action slot", () => {
    const localized = mount(TactProvider, {
      props: { locale: ru },
      slots: {
        default: () => h(TactDataTable, { columns, rows: [] })
      }
    })
    expect(localized.text()).toContain(ru.messages.common.noData)

    const custom = mount(TactDataTable, {
      props: { columns, rows: [], emptyTitle: "Nothing here" },
      slots: {
        "empty-action": '<button type="button">Reload</button>'
      }
    })
    expect(custom.text()).toContain("Nothing here")
    expect(custom.get("tbody button").text()).toBe("Reload")
  })

  it("applies mobileBreakpoint classes", () => {
    const wrapper = mount(TactDataTable, {
      props: { columns, rows, mobileBreakpoint: "lg" }
    })

    expect(wrapper.find(".hidden.lg\\:block").exists()).toBe(true)
    expect(wrapper.find(".block.lg\\:hidden").exists()).toBe(true)
  })
})
