import StarterKit from "@tiptap/starter-kit"
import { Editor } from "@tiptap/vue-3"
import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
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

describe("TactRichEditor", () => {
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
