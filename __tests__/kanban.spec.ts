import { mount } from "@vue/test-utils"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { h } from "vue"
import { TactDropdown, TactProvider } from "../src"
import { type KanbanColumn, TactKanbanBoard } from "../src/kanban"
import { resolveUiKitLocale } from "../src/locales"

const createColumns = (): KanbanColumn[] => [
  {
    id: "todo",
    title: "To do",
    cards: ["a", "b", "c", "d"].map((id) => ({ id, title: `Card ${id}` }))
  },
  { id: "done", title: "Done", cards: [] }
]

const mountBoard = () => mount(TactKanbanBoard, { props: { modelValue: createColumns() } })
type Board = ReturnType<typeof mountBoard>

const order = (board: Board) => {
  const columns = (board.emitted("update:modelValue")?.at(-1)?.[0] ??
    createColumns()) as KanbanColumn[]
  return columns.map(({ cards }) => cards.map(({ id }) => id).join(""))
}
const search = (board: Board, text: string) =>
  board.find('input[placeholder="Filter cards..."]').setValue(text)
const card = (board: Board, id: string) => board.find(`[data-kanban-card="${id}"]`)
const pointer = (type: string, options: PointerEventInit) =>
  window.dispatchEvent(new PointerEvent(type, { pointerId: 1, ...options }))
const press = (board: Board, id: string, options: PointerEventInit = {}) =>
  card(board, id).element.dispatchEvent(
    new PointerEvent("pointerdown", { pointerId: 1, clientX: 50, clientY: 50, ...options })
  )

describe("TactKanbanBoard", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  // Every element is a point at 0,0 here, so a card dragged there goes to the end of the column
  it("drags a card and reports its place in the whole column", async () => {
    const board = mountBoard()
    press(board, "b")
    pointer("pointermove", { clientX: 0, clientY: 0 })
    pointer("pointerup", { clientX: 0, clientY: 0 })
    expect(order(board)).toEqual(["acdb", ""])
    expect(board.emitted("move")![0]![0]).toMatchObject({ toColumnId: "todo", toIndex: 3 })
    board.unmount()
  })

  it("returns the card to its place among the filtered ones", async () => {
    const board = mountBoard()
    await search(board, "Card b")
    press(board, "b")
    pointer("pointermove", { clientX: 0, clientY: 0 })
    await board.vm.$nextTick()
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))
    expect(order(board)).toEqual(["abcd", ""])
    expect(board.emitted("move")).toBeUndefined()
    board.unmount()
  })

  it("moves past the next visible card with the keyboard", async () => {
    const columns = createColumns()
    columns[0]!.cards[1]!.title = "Hidden"
    const board = mount(TactKanbanBoard, { props: { modelValue: columns } })
    await search(board, "Card")
    await board.find('[aria-label="Move Card a down"]').trigger("click")
    expect(order(board)).toEqual(["bcad", ""])
    board.unmount()
  })

  it("leaves a swipe to the page and picks the card up after a hold", async () => {
    const board = mountBoard()
    const isLifted = () => Boolean(document.querySelector("body > div.fixed"))

    press(board, "b", { pointerType: "touch" })
    pointer("pointermove", { clientX: 50, clientY: 20 })
    vi.advanceTimersByTime(1000)
    pointer("pointermove", { clientX: 0, clientY: 0 })
    await board.vm.$nextTick()
    expect(isLifted()).toBe(false)
    expect(board.emitted("update:modelValue")).toBeUndefined()

    press(board, "b", { pointerType: "touch" })
    pointer("pointermove", { clientX: 52, clientY: 50 })
    vi.advanceTimersByTime(300)
    await board.vm.$nextTick()
    expect(isLifted()).toBe(true)
    pointer("pointermove", { clientX: 0, clientY: 0 })
    pointer("pointerup", { clientX: 0, clientY: 0 })
    expect(order(board)).toEqual(["acdb", ""])
    board.unmount()
  })

  it("is translated", async () => {
    const board = mount(TactProvider, {
      props: { locale: resolveUiKitLocale("ru") },
      slots: { default: () => h(TactKanbanBoard, { modelValue: createColumns() }) }
    })
    expect(board.text()).toContain("Добавить карточку")
    expect(board.find('[role="region"]').attributes("aria-label")).toBe("Канбан-доска")
    expect(board.html()).not.toMatch(/Swimlanes|Add card/)
    board.unmount()
  })

  it("keeps the name of a column when renaming is given up", async () => {
    const board = mountBoard()
    const rename = async (name: string) => {
      board.getComponent(TactDropdown).vm.$emit("select", "rename")
      await board.vm.$nextTick()
      const field = board.get<HTMLInputElement>('[data-kanban-column="todo"] form input')
      await field.setValue(name)
      return field
    }
    const field = await rename("Never")
    await field.trigger("keydown", { key: "Escape" })
    // A browser takes the focus away from a field that is removed
    field.element.dispatchEvent(new FocusEvent("blur"))
    expect(board.emitted("update:modelValue")).toBeUndefined()

    await (await rename("Next")).trigger("blur")
    expect(board.emitted("update:modelValue")).toHaveLength(1)
    expect((board.emitted("update:modelValue")![0]![0] as KanbanColumn[])[0]!.title).toBe("Next")
    board.unmount()
  })

  it("has one title in the dialog of a card", async () => {
    const board = mountBoard()
    await card(board, "a").get("button, [role='button']").trigger("click")
    await board.vm.$nextTick()
    const ids = Array.from(document.querySelectorAll('[role="dialog"] [id]'), ({ id }) => id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
    board.unmount()
  })
})
