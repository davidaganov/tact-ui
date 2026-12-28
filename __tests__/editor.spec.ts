import StarterKit from "@tiptap/starter-kit"
import { Editor, EditorContent, type JSONContent } from "@tiptap/vue-3"
import { mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import { TactRichEditor } from "../src/editor"
import {
  CalloutNode,
  ImageNode,
  SimpleTableCellNode,
  SimpleTableHeaderNode,
  SimpleTableNode,
  SimpleTableRowNode,
  TaskItemNode,
  TaskListNode
} from "../src/editor/editorExtensions"
import { docToMarkdown, markdownToHtml } from "../src/editor/editorMarkdown"
import {
  addTableColumn,
  addTableRow,
  deleteTableColumn,
  deleteTableRow
} from "../src/editor/editorTable"

const createEditor = (content: string) =>
  new Editor({
    element: document.createElement("div"),
    content,
    extensions: [
      StarterKit.configure({ trailingNode: false }),
      TaskListNode,
      TaskItemNode,
      CalloutNode,
      ImageNode,
      SimpleTableNode,
      SimpleTableRowNode,
      SimpleTableHeaderNode,
      SimpleTableCellNode
    ]
  })

const blocks = (editor: Editor) => (editor.getJSON() as JSONContent).content!

/** Puts the cursor behind a text and presses a key */
const press = (editor: Editor, after: string, key: string) => {
  let position = 0
  editor.state.doc.descendants((node, at) => {
    if (node.isText && node.text === after) position = at + node.nodeSize
  })
  if (position) editor.commands.setTextSelection(position)
  editor.view.dom.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: key.replace("Shift-", ""),
      shiftKey: key.startsWith("Shift-"),
      bubbles: true,
      cancelable: true
    })
  )
}

const mountEditor = (modelValue: string) =>
  mount(TactRichEditor, { props: { modelValue }, attachTo: document.body })

const openMode = async (wrapper: ReturnType<typeof mountEditor>, name: string) => {
  await wrapper
    .findAll('[role="tab"]')
    .find((tab) => tab.text() === name)!
    .trigger("click")
}

describe("Markdown of the editor", () => {
  it.each([
    ["headings and text", "<h2>Title</h2><p>One<br>two</p><p></p><p>three</p>"],
    [
      "marks",
      "<p><strong>a <em>b</em></strong> <em>c</em> <s>d</s> <u>e</u> <code>f*`g</code></p>"
    ],
    ["a link", '<p><a href="https://a.b/(c)">text <strong>bold</strong></a></p>'],
    [
      "nested lists",
      "<ol start=3><li><p>a</p><ul><li><p>b</p></li></ul></li><li><p>c</p><p>more</p></li></ol>"
    ],
    [
      "tasks",
      '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>done</p></li>' +
        '<li data-type="taskItem" data-checked="false"><p>todo</p></li></ul>'
    ],
    ["two lists in a row", "<ul><li><p>a</p></li></ul><ul><li><p>b</p></li></ul>"],
    [
      "a table",
      "<table><tr><th>A|B</th><th></th></tr><tr><td><strong>1</strong></td><td>x<br>y</td></tr></table>"
    ],
    ["code", '<pre><code class="language-ts">if (a &lt; b) {}\n\n```</code></pre>'],
    [
      "quotes",
      '<blockquote><p>a</p><blockquote><p>b</p></blockquote></blockquote><div data-type="callout"><p>c</p><p>d</p></div>'
    ],
    ["an image and a line", '<img src="/a (1).png" alt="a [b]"><hr><p>end</p>'],
    [
      "text that looks like Markdown",
      "<p># no</p><p>- no</p><p>1. no</p><p>&gt; no</p><p>---</p><p>*a* _b_ `c` [d](e) snake_case 5 * 3</p>"
    ],
    ["text that looks like HTML", "<p>&lt;b&gt; &amp;lt; a &lt; b &lt;br&gt; &lt;u&gt;</p>"]
  ])("keeps %s", (_, html) => {
    const editor = createEditor(html)
    const before = editor.getJSON()
    editor.commands.setContent(markdownToHtml(docToMarkdown(before)))
    expect(editor.getJSON()).toEqual(before)
    editor.destroy()
  })

  it("reads Markdown typed by hand", () => {
    expect(markdownToHtml("Hello **world**, 2 * 3 * 4 and snake_case_name")).toBe(
      "<p>Hello <strong>world</strong>, 2 * 3 * 4 and snake_case_name</p>"
    )
    expect(markdownToHtml("1. a\n2. b\n  - c\n\ntext")).toBe(
      "<ol><li><p>a</p></li><li><p>b</p><ul><li><p>c</p></li></ul></li></ol><p>text</p>"
    )
    expect(markdownToHtml("> [!NOTE] Same line")).toBe(
      '<div data-type="callout"><p>Same line</p></div>'
    )
  })

  it("shows HTML as text", () => {
    expect(markdownToHtml('<img src=x onerror="alert(1)">')).toBe(
      "<p>&lt;img src=x onerror=&quot;alert(1)&quot;&gt;</p>"
    )
    expect(markdownToHtml('[a](https://a.b"onclick="x)')).not.toContain('"onclick')
  })
})

describe("Keys in lists and tables", () => {
  const table =
    "<table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table><p>after</p>"
  const rows = (editor: Editor) =>
    blocks(editor)[0]!.content!.map((row) =>
      row.content!.map((cell) => cell.content?.[0]?.text ?? "")
    )

  it("starts the next task with Enter and ends the list on an empty one", () => {
    const editor = createEditor(
      '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>done</p></li></ul>'
    )
    press(editor, "done", "Enter")
    const items = () => blocks(editor)[0]!.content!
    expect(items().map((item) => item.attrs!.checked)).toEqual([true, false])

    press(editor, "", "Enter")
    expect(items()).toHaveLength(1)
    expect(blocks(editor).at(-1)!.type).toBe("paragraph")
    editor.destroy()
  })

  it("moves through the cells of a table and adds a row at its end", () => {
    const editor = createEditor(table)
    press(editor, "A", "Enter")
    editor.commands.insertContent("a")
    press(editor, "1a", "Tab")
    editor.commands.insertContent("b")
    press(editor, "2b", "Shift-Tab")
    editor.commands.insertContent("c")
    expect(rows(editor)).toEqual([
      ["A", "B"],
      ["1ac", "2b"]
    ])

    press(editor, "2b", "Enter")
    editor.commands.insertContent("below")
    press(editor, "below", "Tab")
    editor.commands.insertContent("first")
    expect(rows(editor).slice(2)).toEqual([
      ["", "below"],
      ["first", ""]
    ])
    editor.destroy()
  })

  it("adds and deletes rows and columns", () => {
    const editor = createEditor(table)
    press(editor, "A", "")
    addTableColumn(editor)
    editor.commands.insertContent("new")
    expect(rows(editor)).toEqual([
      ["A", "new", "B"],
      ["1", "", "2"]
    ])
    addTableRow(editor)
    editor.commands.insertContent("row")
    expect(rows(editor)[1]).toEqual(["", "row", ""])

    deleteTableRow(editor)
    press(editor, "new", "")
    deleteTableColumn(editor)
    expect(rows(editor)).toEqual([
      ["A", "B"],
      ["1", "2"]
    ])

    press(editor, "A", "")
    deleteTableRow(editor)
    expect(rows(editor)).toEqual([["1", "2"]])
    press(editor, "1", "")
    deleteTableRow(editor)
    expect(blocks(editor).map((node) => node.type)).toEqual(["paragraph"])
    editor.destroy()
  })
})

describe("TactRichEditor", () => {
  it("turns task lists and callouts on and off", async () => {
    const wrapper = mountEditor("<p>text</p>")
    await wrapper.vm.$nextTick()
    const html = () => wrapper.emitted("update:modelValue")!.at(-1)![0] as string
    for (const [name, type] of [
      ["Task list", "taskList"],
      ["Callout", "callout"]
    ]) {
      const button = wrapper.get(`button[aria-label="${name}"]`)
      await button.trigger("click")
      expect(html().split(`data-type="${type}"`)).toHaveLength(2)
      await button.trigger("click")
      expect(html()).toMatch(/^<p>text<\/p>/)
    }
    wrapper.unmount()
  })

  it("offers in a table only what a cell can hold", async () => {
    const wrapper = mountEditor("<table><tr><td>1</td></tr></table>")
    await wrapper.vm.$nextTick()
    const names = () =>
      wrapper.findAll('[role="toolbar"] button').map((button) => button.attributes("aria-label"))
    const { editor } = wrapper.getComponent(EditorContent).props() as { editor: Editor }
    editor.commands.setTextSelection(4)
    await vi.waitFor(() => expect(names()).toContain("Add column"))
    expect(names()).toContain("Bold")
    expect(names()).not.toContain("Insert table")

    editor.commands.insertContent(" /")
    await wrapper.vm.$nextTick()
    expect(document.querySelector("[data-editor-slash-menu]")).toBeNull()
    wrapper.unmount()
  })

  it("adds a link without a selection and removes it again", async () => {
    const wrapper = mountEditor("<p></p>")
    await wrapper.vm.$nextTick()
    const html = () => wrapper.emitted("update:modelValue")!.at(-1)![0] as string
    const button = (name: string) =>
      wrapper
        .findAll("button")
        .find((item) => item.attributes("aria-label") === name || item.text() === name)!

    await button("Insert link").trigger("click")
    await wrapper.get("form input").setValue("https://a.b")
    await wrapper.get("form").trigger("submit")
    expect(html()).toMatch(/<a [^>]*href="https:\/\/a\.b"[^>]*>https:\/\/a\.b<\/a> /)

    const { editor } = wrapper.getComponent(EditorContent).props() as { editor: Editor }
    editor.commands.setTextSelection(4)
    await button("Insert link").trigger("click")
    await button("Remove link").trigger("click")
    expect(html()).not.toContain("<a ")
    expect(wrapper.find("form").exists()).toBe(false)
    wrapper.unmount()
  })

  it("previews only what the editor supports", async () => {
    const wrapper = mountEditor(
      '<p>Hi<img src="x" onerror="alert(1)"> <a href="javascript:alert(1)">link</a></p><div onclick="alert(1)">block</div>'
    )
    await wrapper.vm.$nextTick()
    await openMode(wrapper, "Preview")
    expect(wrapper.text()).toContain("Hi")
    expect(wrapper.html()).toContain('src="x"')
    expect(wrapper.html()).not.toMatch(/onerror|onclick|javascript:/)
    wrapper.unmount()
  })

  it("does not let HTML or scripts from Markdown into the model", async () => {
    const wrapper = mountEditor("<p>Hi</p>")
    await wrapper.vm.$nextTick()
    await openMode(wrapper, "Markdown")
    await wrapper
      .get("textarea")
      .setValue('**bold** <img src=x onerror="alert(1)"> [link](javascript:alert(1))')

    const html = wrapper.emitted("update:modelValue")!.at(-1)![0] as string
    expect(html).toContain("<strong>bold</strong> &lt;img")
    expect(html).not.toMatch(/<img|href="javascript:/)
    wrapper.unmount()
  })

  it("changes nothing when Markdown is only looked at", async () => {
    const wrapper = mountEditor(
      "<ol><li><p>a</p></li></ol><table><tbody><tr><td>1</td></tr></tbody></table><p><u>b</u></p>"
    )
    await wrapper.vm.$nextTick()
    await openMode(wrapper, "Markdown")
    expect((wrapper.get("textarea").element as HTMLTextAreaElement).value).toBe(
      "1. a\n\n| 1 |\n| --- |\n\n<u>b</u>"
    )
    await openMode(wrapper, "Rich")
    expect(wrapper.emitted("update:modelValue")).toBeUndefined()
    expect(wrapper.find("ol").exists()).toBe(true)
    expect(wrapper.find("td").exists()).toBe(true)
    wrapper.unmount()
  })

  it("shows a value set from outside in Markdown", async () => {
    const wrapper = mountEditor("<p>old</p>")
    await wrapper.vm.$nextTick()
    await openMode(wrapper, "Markdown")
    await wrapper.setProps({ modelValue: "<h2>new</h2>" })
    expect((wrapper.get("textarea").element as HTMLTextAreaElement).value).toBe("## new")
    wrapper.unmount()
  })
})
