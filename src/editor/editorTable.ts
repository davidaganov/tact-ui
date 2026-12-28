import type { Editor as VueEditor } from "@tiptap/vue-3"

/** The parts that the editor of an extension has as well */
type Editor = Pick<VueEditor, "chain" | "schema" | "state">

/** The table around the cursor, `start` is the position of its first row */
const findCell = (editor: Editor) => {
  const { $from } = editor.state.selection
  for (let depth = $from.depth; depth > 0; depth--) {
    const table = $from.node(depth)
    if (table.type.name !== "simpleTable") continue
    return {
      table,
      start: $from.start(depth),
      row: $from.index(depth),
      column: $from.index(depth + 1)
    }
  }
  return null
}
type TableCell = NonNullable<ReturnType<typeof findCell>>

const rowPosition = ({ table, start }: TableCell, row: number) => {
  let position = start
  for (let index = 0; index < row; index++) position += table.child(index).nodeSize
  return position
}

const cellPosition = (cell: TableCell, row: number, column: number) => {
  let position = rowPosition(cell, row) + 1
  for (let index = 0; index < column; index++) {
    position += cell.table.child(row).child(index).nodeSize
  }
  return position
}

const goToCell = (editor: Editor, cell: TableCell, row: number, column: number) => {
  const target = cell.table.maybeChild(row)?.maybeChild(column)
  if (!target) return false
  // Behind the text of the cell
  const position = cellPosition(cell, row, column) + 1 + target.content.size
  return editor.chain().focus().setTextSelection(position).run()
}

export const addTableRow = (editor: Editor, column = findCell(editor)?.column ?? 0) => {
  const cell = findCell(editor)
  if (!cell) return false
  const { simpleTableRow, simpleTableCell } = editor.schema.nodes
  const cells = Array.from({ length: cell.table.child(cell.row).childCount }, () =>
    simpleTableCell!.create()
  )
  const position = rowPosition(cell, cell.row + 1)
  return editor
    .chain()
    .focus()
    .command(({ tr }) => Boolean(tr.insert(position, simpleTableRow!.create(null, cells))))
    .setTextSelection(position + 2 + column * 2)
    .run()
}

export const addTableColumn = (editor: Editor) => {
  const cell = findCell(editor)
  if (!cell) return false
  // From the last row up, so that the positions of the rows above stay right
  const rows = Array.from({ length: cell.table.childCount }, (_, row) => row).reverse()
  const position = cellPosition(cell, cell.row, cell.column + 1)
  return editor
    .chain()
    .focus()
    .command(({ tr }) => {
      for (const row of rows) {
        const node = cell.table.child(row)
        const column = Math.min(cell.column, node.childCount - 1)
        tr.insert(cellPosition(cell, row, column + 1), node.child(column).type.create())
      }
      return true
    })
    .setTextSelection(position + 1 + cell.row * 2)
    .run()
}

const deleteTable = (editor: Editor) => editor.chain().focus().deleteNode("simpleTable").run()

export const deleteTableRow = (editor: Editor) => {
  const cell = findCell(editor)
  if (!cell) return false
  if (cell.table.childCount === 1) return deleteTable(editor)
  return editor
    .chain()
    .focus()
    .deleteRange({ from: rowPosition(cell, cell.row), to: rowPosition(cell, cell.row + 1) })
    .run()
}

export const deleteTableColumn = (editor: Editor) => {
  const cell = findCell(editor)
  if (!cell) return false
  if (cell.table.child(cell.row).childCount === 1) return deleteTable(editor)
  const rows = Array.from({ length: cell.table.childCount }, (_, row) => row).reverse()
  return editor
    .chain()
    .focus()
    .command(({ tr }) => {
      for (const row of rows) {
        const count = cell.table.child(row).childCount
        if (count === 1 || cell.column >= count) continue
        tr.delete(cellPosition(cell, row, cell.column), cellPosition(cell, row, cell.column + 1))
      }
      return true
    })
    .run()
}

/** A cell has no paragraphs, so the usual keys would only cut it in two */
export const tableShortcuts = {
  Enter: ({ editor }: { editor: Editor }) => {
    const cell = findCell(editor)
    if (!cell) return false
    return goToCell(editor, cell, cell.row + 1, cell.column) || addTableRow(editor)
  },
  Tab: ({ editor }: { editor: Editor }) => {
    const cell = findCell(editor)
    if (!cell) return false
    return (
      goToCell(editor, cell, cell.row, cell.column + 1) ||
      goToCell(editor, cell, cell.row + 1, 0) ||
      addTableRow(editor, 0)
    )
  },
  "Shift-Tab": ({ editor }: { editor: Editor }) => {
    const cell = findCell(editor)
    if (!cell) return false
    if (cell.column > 0) return goToCell(editor, cell, cell.row, cell.column - 1)
    const above = cell.table.maybeChild(cell.row - 1)
    return above ? goToCell(editor, cell, cell.row - 1, above.childCount - 1) : false
  }
}
