import { mergeAttributes, Node } from "@tiptap/vue-3"
import { tableShortcuts } from "./editorTable"

export const TaskListNode = Node.create({
  name: "taskList",
  group: "block list",
  content: "taskItem+",
  parseHTML() {
    return [{ tag: 'ul[data-type="taskList"]', priority: 51 }]
  },
  renderHTML({ HTMLAttributes }) {
    return ["ul", mergeAttributes(HTMLAttributes, { "data-type": "taskList" }), 0]
  }
})

export const TaskItemNode = Node.create({
  name: "taskItem",
  content: "paragraph block*",
  defining: true,
  addAttributes() {
    return {
      checked: {
        default: false,
        // A new item after a finished one is not finished
        keepOnSplit: false,
        parseHTML: (el) => el.getAttribute("data-checked") === "true",
        renderHTML: (attrs) => ({ "data-checked": attrs.checked ? "true" : "false" })
      }
    }
  },
  parseHTML() {
    return [{ tag: 'li[data-type="taskItem"]', priority: 51 }]
  },
  renderHTML({ node, HTMLAttributes }) {
    return [
      "li",
      mergeAttributes(HTMLAttributes, { "data-type": "taskItem" }),
      [
        "label",
        { contenteditable: "false", class: "tact-task-checkbox" },
        [
          "input",
          {
            type: "checkbox",
            ...(node.attrs.checked ? { checked: "checked" } : {})
          }
        ]
      ],
      ["div", { class: "tact-task-content" }, 0]
    ]
  },
  addKeyboardShortcuts() {
    return {
      Enter: () => this.editor.commands.splitListItem(this.name),
      Tab: () => this.editor.commands.sinkListItem(this.name),
      "Shift-Tab": () => this.editor.commands.liftListItem(this.name)
    }
  },
  addNodeView() {
    return ({ node, editor, getPos }) => {
      const li = document.createElement("li")
      li.dataset.type = "taskItem"
      li.dataset.checked = node.attrs.checked ? "true" : "false"

      const label = document.createElement("label")
      label.contentEditable = "false"
      label.className = "tact-task-checkbox"

      const input = document.createElement("input")
      input.type = "checkbox"
      input.checked = Boolean(node.attrs.checked)
      input.addEventListener("change", () => {
        if (!editor.isEditable || typeof getPos !== "function") return
        const pos = getPos()
        if (typeof pos !== "number") return
        editor.view.dispatch(
          editor.state.tr.setNodeMarkup(pos, undefined, {
            ...node.attrs,
            checked: input.checked
          })
        )
      })
      label.appendChild(input)

      const contentDOM = document.createElement("div")
      contentDOM.className = "tact-task-content"

      li.appendChild(label)
      li.appendChild(contentDOM)

      return {
        dom: li,
        contentDOM,
        update(updatedNode) {
          if (updatedNode.type.name !== "taskItem") return false
          li.dataset.checked = updatedNode.attrs.checked ? "true" : "false"
          input.checked = Boolean(updatedNode.attrs.checked)
          return true
        }
      }
    }
  }
})

export const CalloutNode = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  parseHTML() {
    return [{ tag: 'div[data-type="callout"]' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-type": "callout" }), 0]
  }
})

export const ImageNode = Node.create({
  name: "image",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: "" },
      alt: { default: "" }
    }
  },
  parseHTML() {
    return [{ tag: "img[src]" }]
  },
  renderHTML({ HTMLAttributes }) {
    return ["img", mergeAttributes({ class: "tact-editor-image" }, HTMLAttributes)]
  }
})

export const SimpleTableNode = Node.create({
  name: "simpleTable",
  group: "block",
  content: "simpleTableRow+",
  parseHTML() {
    return [{ tag: "table" }]
  },
  renderHTML({ HTMLAttributes }) {
    return ["table", mergeAttributes({ class: "tact-editor-table" }, HTMLAttributes), ["tbody", 0]]
  },
  addKeyboardShortcuts: () => tableShortcuts
})

export const SimpleTableRowNode = Node.create({
  name: "simpleTableRow",
  content: "(simpleTableHeader | simpleTableCell)+",
  parseHTML() {
    return [{ tag: "tr" }]
  },
  renderHTML({ HTMLAttributes }) {
    return ["tr", HTMLAttributes, 0]
  }
})

export const SimpleTableHeaderNode = Node.create({
  name: "simpleTableHeader",
  content: "inline*",
  isolating: true,
  parseHTML() {
    return [{ tag: "th" }]
  },
  renderHTML({ HTMLAttributes }) {
    return ["th", HTMLAttributes, 0]
  }
})

export const SimpleTableCellNode = Node.create({
  name: "simpleTableCell",
  content: "inline*",
  isolating: true,
  parseHTML() {
    return [{ tag: "td" }]
  },
  renderHTML({ HTMLAttributes }) {
    return ["td", HTMLAttributes, 0]
  }
})
