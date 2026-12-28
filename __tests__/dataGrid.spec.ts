import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { TactDataGrid } from "../src/table"

const columns = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "sum", header: "Sum" }
]
const people = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ id: i, name: `User ${i + 1}`, sum: (i * 37) % 100 }))

const mountGrid = (props: Record<string, unknown> = {}) =>
  mount(TactDataGrid, {
    props: { data: people(5), columns, ...props },
    attachTo: document.body
  })
type Grid = ReturnType<typeof mountGrid>

const names = (grid: Grid) => grid.findAll("tbody tr").map((row) => row.findAll("td")[1]!.text())
const button = (grid: Grid, text: string) =>
  grid.findAll("button").find((item) => item.text() === text)!
const checked = (grid: Grid) =>
  grid
    .findAll("tbody tr")
    .filter((row) => row.find('[data-state="checked"]').exists())
    .map((row) => row.findAll("td")[1]!.text())
const selections = (grid: Grid) =>
  (grid.emitted("selection-change") ?? []).map(([rows]) =>
    (rows as { name: string }[]).map(({ name }) => name)
  )

describe("TactDataGrid", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("sorts by a column", async () => {
    const data = ["Cem", "Ann", "bob"].map((name, i) => ({ name, sum: [5, 10, 1][i]! }))
    const grid = mountGrid({ data })
    const header = grid.findAll("th[data-column]")[0]!
    expect(header.attributes("aria-sort")).toBe("none")

    await button(grid, "Name").trigger("click")
    expect(names(grid)).toEqual(["Ann", "bob", "Cem"])
    expect(header.attributes("aria-sort")).toBe("ascending")
    await button(grid, "Name").trigger("click")
    expect(names(grid)).toEqual(["Cem", "bob", "Ann"])
    await button(grid, "Sum").trigger("click")
    expect(names(grid)).toEqual(["Ann", "Cem", "bob"])
  })

  it("shows what a search finds from any page", async () => {
    const grid = mountGrid({ data: people(25), pageSize: 10 })
    await button(grid, "Next").trigger("click")
    expect(names(grid)[0]).toBe("User 11")
    await grid.find("input").setValue("User 3")
    expect(names(grid)).toEqual(["User 3"])
  })

  it("stays on an existing page when rows disappear", async () => {
    const grid = mountGrid({ data: people(25), pageSize: 10 })
    await button(grid, "Next").trigger("click")
    await button(grid, "Next").trigger("click")
    await grid.setProps({ data: people(12) })
    await flushPromises()
    expect(names(grid).length).toBeGreaterThan(0)
  })

  it("keeps the selection with its record", async () => {
    const data = people(3)
    const grid = mountGrid({ data })
    await grid.find('[aria-label="Select row 2"]').trigger("click")
    expect(checked(grid)).toEqual(["User 2"])

    await grid.setProps({ data: [{ id: 9, name: "New", sum: 0 }, ...data] })
    expect(checked(grid)).toEqual(["User 2"])
    await grid.setProps({ data: data.filter(({ name }) => name !== "User 2") })
    expect(checked(grid)).toEqual([])
    expect(selections(grid)).toEqual([["User 2"], []])
  })

  it("finds the record in new objects with rowKey", async () => {
    const grid = mountGrid({ data: people(3), rowKey: "id" })
    await grid.find('[aria-label="Select row 2"]').trigger("click")
    await grid.setProps({ data: people(3).reverse() })
    expect(checked(grid)).toEqual(["User 2"])
    expect(selections(grid)).toEqual([["User 2"]])

    await grid.setProps({ rowKey: undefined, data: people(3) })
    expect(checked(grid)).toEqual([])
  })

  it("selects every row of a virtual table, not only the rendered ones", async () => {
    const grid = mountGrid({ data: people(300), virtual: true })
    expect(grid.findAll("tbody tr").length).toBeLessThan(40)
    await grid.find('[aria-label="Select all rows"]').trigger("click")
    expect(selections(grid).at(-1)).toHaveLength(300)
  })

  it("does not lose the selection in a search", async () => {
    const grid = mountGrid()
    await grid.find('[aria-label="Select row 1"]').trigger("click")
    await grid.find("input").setValue("User 4")
    await grid.find('[aria-label="Select row 1"]').trigger("click")
    expect(grid.text()).toContain("2 selected")
    expect(selections(grid).at(-1)).toEqual(["User 1", "User 4"])
  })

  it("places pinned columns next to each other", async () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 120, 40))
    const grid = mountGrid()
    await button(grid, "Columns").trigger("click")
    await flushPromises()
    for (const name of ["Name", "Sum"]) {
      document.querySelector<HTMLElement>(`[aria-label="Pin ${name}"]`)!.click()
      await flushPromises()
    }
    const cells = grid.findAll("tbody tr")[0]!.findAll("td")
    expect((cells[1]!.element as HTMLElement).style.left).toBe("0px")
    expect((cells[2]!.element as HTMLElement).style.left).toBe("120px")
    grid.unmount()
  })

  it("marks the encoding of the exported file for Excel", async () => {
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
    const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x")
    const grid = mountGrid({ data: [{ name: "Анна", sum: 1 }] })
    await button(grid, "CSV").trigger("click")
    const bytes = new Uint8Array(await (create.mock.calls[0]![0] as Blob).arrayBuffer())
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf])
    expect(grid.emitted("export-csv")![0]![0]).toBe("Name,Sum\r\nАнна,1")
  })
})
