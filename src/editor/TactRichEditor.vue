<script setup lang="ts">
import StarterKit from "@tiptap/starter-kit"
import { EditorContent, useEditor } from "@tiptap/vue-3"
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import {
  BetweenHorizontalEnd,
  BetweenVerticalEnd,
  Bold,
  CheckSquare,
  Code,
  FileCode2,
  FoldHorizontal,
  FoldVertical,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Info,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Table2,
  Underline,
  Undo2
} from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import TactInput from "../components/ui/TactInput.vue"
import TactTabStrip from "../components/ui/TactTabStrip.vue"
import TactTextarea from "../components/ui/TactTextarea.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import { formatMessage } from "../lib/formatMessage"
import EditorBubbleMenu from "./EditorBubbleMenu.vue"
import {
  CalloutNode,
  ImageNode,
  SimpleTableCellNode,
  SimpleTableHeaderNode,
  SimpleTableNode,
  SimpleTableRowNode,
  TaskItemNode,
  TaskListNode
} from "./editorExtensions"
import { docToMarkdown, markdownToHtml } from "./editorMarkdown"
import EditorSlashMenu, { type SlashCommandItem } from "./EditorSlashMenu.vue"
import { addTableColumn, addTableRow, deleteTableColumn, deleteTableRow } from "./editorTable"
import translations from "./messages.json"

const props = withDefaults(
  defineProps<{
    editable?: boolean
    minHeight?: string
    showModeSwitch?: boolean
    showWordCount?: boolean
    ariaLabel?: string
  }>(),
  {
    editable: true,
    minHeight: "200px",
    showModeSwitch: true,
    showWordCount: true,
    ariaLabel: undefined
  }
)

const model = defineModel<string>({ default: "" })

const { portalTarget, messages } = useAddonConfig("editor", translations)
const editorText = computed(() => messages.value.editor)
const modeOptions = computed(() => [
  { value: "rich", label: editorText.value?.modeRich ?? "Rich" },
  { value: "markdown", label: editorText.value?.modeMarkdown ?? "Markdown" },
  { value: "preview", label: editorText.value?.modePreview ?? "Preview" }
])
const modeLabel = computed(() => {
  if (mode.value === "markdown") return editorText.value?.modeMarkdown ?? "Markdown"
  if (mode.value === "preview") return editorText.value?.modePreview ?? "Preview"
  return editorText.value?.modeRich ?? "Rich"
})
const surfaceRef = ref<HTMLElement | null>(null)
const mode = ref<"rich" | "markdown" | "preview">("rich")
const markdownSource = ref("")
const bubblePos = ref<{ x: number; y: number } | null>(null)
const slashState = ref<{
  query: string
  from: number
  to: number
  x: number
  y: number
  placement: "bottom" | "top"
} | null>(null)
const slashIndex = ref(0)
const activeInsertBar = ref<"link" | "image" | null>(null)
const insertUrl = ref("")
const insertAlt = ref("")

const toggleTaskList = () => editor.value?.chain().focus().toggleList("taskList", "taskItem").run()
const toggleCallout = () => editor.value?.chain().focus().toggleWrap("callout").run()

const insertTable = () => {
  const row = (type: string, texts: string[]) => ({
    type: "simpleTableRow",
    content: texts.map((text) => ({ type, content: [{ type: "text", text }] }))
  })
  const column = editorText.value?.sampleColumn ?? "Column {name}"
  const cell = editorText.value?.sampleValue ?? "Value {name}"
  editor.value
    ?.chain()
    .focus()
    .insertContent({
      type: "simpleTable",
      content: [
        row("simpleTableHeader", [
          formatMessage(column, { name: "A" }),
          formatMessage(column, { name: "B" })
        ]),
        row("simpleTableCell", [formatMessage(cell, { name: 1 }), formatMessage(cell, { name: 2 })])
      ]
    })
    .run()
}

const openInsertBar = (kind: "link" | "image") => {
  activeInsertBar.value = kind
  insertUrl.value =
    kind === "link" ? String(editor.value?.getAttributes("link").href ?? "https://") : ""
  insertAlt.value = ""
  bubblePos.value = null
}

const slashCommands = computed<SlashCommandItem[]>(() => [
  {
    id: "h2",
    label: editorText.value?.heading2 ?? "Heading 2",
    description: editorText.value?.heading2Hint ?? "Section heading",
    icon: Heading2,
    run: () => editor.value?.chain().focus().toggleHeading({ level: 2 }).run()
  },
  {
    id: "h3",
    label: editorText.value?.heading3 ?? "Heading 3",
    description: editorText.value?.heading3Hint ?? "Subsection heading",
    icon: Heading3,
    run: () => editor.value?.chain().focus().toggleHeading({ level: 3 }).run()
  },
  {
    id: "bullet",
    label: editorText.value?.bulletList ?? "Bullet list",
    description: editorText.value?.bulletListHint ?? "Unordered list",
    icon: List,
    run: () => editor.value?.chain().focus().toggleBulletList().run()
  },
  {
    id: "ordered",
    label: editorText.value?.orderedList ?? "Numbered list",
    description: editorText.value?.orderedListHint ?? "Ordered steps",
    icon: ListOrdered,
    run: () => editor.value?.chain().focus().toggleOrderedList().run()
  },
  {
    id: "tasks",
    label: editorText.value?.taskList ?? "Task list",
    description: editorText.value?.taskListHint ?? "Interactive checklist",
    icon: CheckSquare,
    run: toggleTaskList
  },
  {
    id: "callout",
    label: editorText.value?.callout ?? "Callout",
    description: editorText.value?.calloutHint ?? "Highlighted note block",
    icon: Info,
    run: toggleCallout
  },
  {
    id: "quote",
    label: editorText.value?.blockquote ?? "Blockquote",
    description: editorText.value?.blockquoteHint ?? "Quoted text",
    icon: Quote,
    run: () => editor.value?.chain().focus().toggleBlockquote().run()
  },
  {
    id: "codeblock",
    label: editorText.value?.codeBlock ?? "Code block",
    description: editorText.value?.codeBlockHint ?? "Fenced code snippet",
    icon: FileCode2,
    run: () => editor.value?.chain().focus().toggleCodeBlock().run()
  },
  {
    id: "table",
    label: editorText.value?.table ?? "Table",
    description: editorText.value?.tableHint ?? "2x2 data table",
    icon: Table2,
    run: insertTable
  },
  {
    id: "image",
    label: editorText.value?.image ?? "Image",
    description: editorText.value?.imageHint ?? "Embed image by URL",
    icon: ImageIcon,
    run: () => openInsertBar("image")
  },
  {
    id: "divider",
    label: editorText.value?.divider ?? "Divider",
    description: editorText.value?.dividerHint ?? "Horizontal rule",
    icon: Minus,
    run: () => editor.value?.chain().focus().setHorizontalRule().run()
  }
])

const filteredSlash = computed(() => {
  const q = slashState.value?.query.trim().toLowerCase() ?? ""
  if (!q) return slashCommands.value
  return slashCommands.value.filter(
    (item) => item.label.toLowerCase().includes(q) || item.id.includes(q)
  )
})

const runSlashItem = (item: SlashCommandItem) => {
  const state = slashState.value
  slashState.value = null
  if (state && editor.value) {
    editor.value.chain().focus().deleteRange({ from: state.from, to: state.to }).run()
  }
  item.run()
}

const syncFloatingMenus = () => {
  const inst = editor.value
  const surface = surfaceRef.value
  if (
    !inst ||
    !surface ||
    !props.editable ||
    mode.value !== "rich" ||
    typeof window === "undefined"
  ) {
    bubblePos.value = null
    slashState.value = null
    return
  }

  const { from, to, empty } = inst.state.selection
  const vw = window.innerWidth
  const vh = window.innerHeight

  if (!empty) {
    slashState.value = null
    try {
      const start = inst.view.coordsAtPos(from)
      const end = inst.view.coordsAtPos(to)
      const top = Math.min(start.top, end.top)
      bubblePos.value = {
        x: Math.max(112, Math.min(vw - 112, (start.left + end.right) / 2)),
        y: Math.max(52, top - 8)
      }
    } catch {
      bubblePos.value = null
    }
    return
  }

  bubblePos.value = null
  const $from = inst.state.selection.$from
  const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, "\ufffc")
  const match = textBefore.match(/(?:^|\s)\/([\p{L}\p{N}-]*)$/u)
  if (!match || inst.isActive("simpleTable")) {
    slashState.value = null
    return
  }
  const query = match[1] ?? ""
  const slashStart = from - query.length - 1
  try {
    const coords = inst.view.coordsAtPos(from)
    const menuWidth = 248
    const menuHeight = 264
    const spaceBelow = vh - coords.bottom
    const spaceAbove = coords.top
    const openAbove = spaceBelow < menuHeight && spaceAbove > spaceBelow
    const x = Math.max(8, Math.min(vw - menuWidth, coords.left))
    const y = openAbove
      ? Math.max(menuHeight + 8, coords.top - 6)
      : Math.min(vh - 8, coords.bottom + 6)
    slashState.value = {
      query,
      from: slashStart,
      to: from,
      x,
      y,
      placement: openAbove ? "top" : "bottom"
    }
    slashIndex.value = 0
  } catch {
    slashState.value = null
  }
}

const handleViewportChange = () => {
  if (bubblePos.value || slashState.value) syncFloatingMenus()
}

const editor = useEditor({
  content: model.value,
  editable: props.editable,
  extensions: [
    StarterKit.configure({
      link: { openOnClick: false }
    }),
    TaskListNode,
    TaskItemNode,
    CalloutNode,
    ImageNode,
    SimpleTableNode,
    SimpleTableRowNode,
    SimpleTableHeaderNode,
    SimpleTableCellNode
  ],
  editorProps: {
    attributes: () => ({
      "aria-label": props.ariaLabel ?? editorText.value?.label ?? "Rich text editor",
      class: "tact-editor-prose ios-field-text outline-none"
    }),
    handleKeyDown: (_view, event) => {
      if (!slashState.value) return false
      const list = filteredSlash.value
      if (event.key === "ArrowDown") {
        event.preventDefault()
        slashIndex.value = list.length ? (slashIndex.value + 1) % list.length : 0
        return true
      }
      if (event.key === "ArrowUp") {
        event.preventDefault()
        slashIndex.value = list.length ? (slashIndex.value - 1 + list.length) % list.length : 0
        return true
      }
      if (event.key === "Enter" && list[slashIndex.value]) {
        event.preventDefault()
        runSlashItem(list[slashIndex.value]!)
        return true
      }
      if (event.key === "Escape") {
        event.preventDefault()
        slashState.value = null
        return true
      }
      return false
    }
  },
  onUpdate: ({ editor: instance }) => {
    const html = instance.getHTML()
    if (html !== model.value) model.value = html
    syncFloatingMenus()
  },
  onSelectionUpdate: () => {
    syncFloatingMenus()
  },
  onBlur: () => {
    bubblePos.value = null
    slashState.value = null
  }
})

const stats = computed(() => {
  const raw =
    mode.value === "markdown"
      ? markdownSource.value
      : (editor.value?.getText() ?? model.value.replace(/<[^>]+>/g, " "))
  const trimmed = raw.trim()
  const words = trimmed ? trimmed.split(/\s+/).length : 0
  return { words, chars: trimmed.length }
})

const readMarkdown = () => {
  markdownSource.value = editor.value ? docToMarkdown(editor.value.getJSON()) : ""
}

// The model may hold any HTML. The document of the editor has only what its schema allows, so
// nothing in it can run a script.
const previewHtml = computed(() =>
  mode.value === "preview" ? (editor.value?.getHTML() ?? "") : ""
)

const handleModeChange = (next: string) => {
  if (next !== "rich" && next !== "markdown" && next !== "preview") return
  if (next === "markdown" && mode.value !== "markdown") readMarkdown()
  bubblePos.value = null
  slashState.value = null
  mode.value = next
}

const handleMarkdownInput = (value: string) => {
  if (!editor.value || value === markdownSource.value) return
  markdownSource.value = value
  editor.value.commands.setContent(markdownToHtml(value), { emitUpdate: false })
  model.value = editor.value.getHTML()
}

const removeLink = () => {
  editor.value?.chain().focus().extendMarkRange("link").unsetLink().run()
  activeInsertBar.value = null
}

const setLink = (url: string) => {
  const inst = editor.value
  if (!inst) return
  if (!inst.state.selection.empty || inst.isActive("link")) {
    inst.chain().focus().extendMarkRange("link").setLink({ href: url }).run()
    return
  }
  // Nothing is selected, so the address is the text. The space ends the link for what comes next.
  const link = { type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] }
  inst
    .chain()
    .focus()
    .insertContent([link, { type: "text", text: " " }])
    .run()
}

const handleApplyInsert = () => {
  // The field starts with the beginning of an address
  const url = insertUrl.value.trim().replace(/^https?:\/\/$/, "")
  if (!url) {
    if (activeInsertBar.value === "link" && editor.value?.isActive("link")) removeLink()
    return
  }
  if (activeInsertBar.value === "link") {
    setLink(url)
  } else if (activeInsertBar.value === "image") {
    editor.value
      ?.chain()
      .focus()
      .insertContent({ type: "image", attrs: { src: url, alt: insertAlt.value.trim() } })
      .run()
  }
  activeInsertBar.value = null
  insertUrl.value = ""
  insertAlt.value = ""
}

const handleCancelInsert = () => {
  activeInsertBar.value = null
}

const tableActions = computed(() => [
  {
    key: "addRow",
    label: editorText.value?.addRow ?? "Add row",
    icon: BetweenHorizontalEnd,
    run: () => editor.value && addTableRow(editor.value)
  },
  {
    key: "addColumn",
    label: editorText.value?.addColumn ?? "Add column",
    icon: BetweenVerticalEnd,
    run: () => editor.value && addTableColumn(editor.value)
  },
  {
    key: "deleteRow",
    label: editorText.value?.deleteRow ?? "Delete row",
    icon: FoldVertical,
    run: () => editor.value && deleteTableRow(editor.value)
  },
  {
    key: "deleteColumn",
    label: editorText.value?.deleteColumn ?? "Delete column",
    icon: FoldHorizontal,
    run: () => editor.value && deleteTableColumn(editor.value)
  }
])

const actions = computed(() => [
  {
    key: "bold",
    label: editorText.value?.bold ?? "Bold",
    icon: Bold,
    active: () => editor.value?.isActive("bold") ?? false,
    run: () => editor.value?.chain().focus().toggleBold().run()
  },
  {
    key: "italic",
    label: editorText.value?.italic ?? "Italic",
    icon: Italic,
    active: () => editor.value?.isActive("italic") ?? false,
    run: () => editor.value?.chain().focus().toggleItalic().run()
  },
  {
    key: "underline",
    label: editorText.value?.underline ?? "Underline",
    icon: Underline,
    active: () => editor.value?.isActive("underline") ?? false,
    run: () => editor.value?.chain().focus().toggleUnderline().run()
  },
  {
    key: "strike",
    label: editorText.value?.strikethrough ?? "Strikethrough",
    icon: Strikethrough,
    active: () => editor.value?.isActive("strike") ?? false,
    run: () => editor.value?.chain().focus().toggleStrike().run()
  },
  {
    key: "h2",
    label: editorText.value?.heading2 ?? "Heading 2",
    icon: Heading2,
    active: () => editor.value?.isActive("heading", { level: 2 }) ?? false,
    run: () => editor.value?.chain().focus().toggleHeading({ level: 2 }).run()
  },
  {
    key: "bulletList",
    label: editorText.value?.bulletList ?? "Bullet list",
    icon: List,
    active: () => editor.value?.isActive("bulletList") ?? false,
    run: () => editor.value?.chain().focus().toggleBulletList().run()
  },
  {
    key: "orderedList",
    label: editorText.value?.orderedList ?? "Numbered list",
    icon: ListOrdered,
    active: () => editor.value?.isActive("orderedList") ?? false,
    run: () => editor.value?.chain().focus().toggleOrderedList().run()
  },
  {
    key: "taskList",
    label: editorText.value?.taskList ?? "Task list",
    icon: CheckSquare,
    active: () => editor.value?.isActive("taskList") ?? false,
    run: toggleTaskList
  },
  {
    key: "blockquote",
    label: editorText.value?.blockquote ?? "Blockquote",
    icon: Quote,
    active: () => editor.value?.isActive("blockquote") ?? false,
    run: () => editor.value?.chain().focus().toggleBlockquote().run()
  },
  {
    key: "callout",
    label: editorText.value?.callout ?? "Callout",
    icon: Info,
    active: () => editor.value?.isActive("callout") ?? false,
    run: toggleCallout
  },
  {
    key: "code",
    label: editorText.value?.inlineCode ?? "Inline code",
    icon: Code,
    active: () => editor.value?.isActive("code") ?? false,
    run: () => editor.value?.chain().focus().toggleCode().run()
  },
  {
    key: "link",
    label: editorText.value?.insertLink ?? "Insert link",
    icon: Link2,
    active: () => editor.value?.isActive("link") ?? false,
    run: () => openInsertBar("link")
  },
  {
    key: "image",
    label: editorText.value?.insertImage ?? "Insert image",
    icon: ImageIcon,
    active: () => false,
    run: () => openInsertBar("image")
  },
  {
    key: "table",
    label: editorText.value?.insertTable ?? "Insert table",
    icon: Table2,
    active: () => false,
    run: insertTable
  }
])
// A cell holds only text, everything else would cut the table in two
const TEXT_ACTIONS = ["bold", "italic", "underline", "strike", "code", "link"]
const isInTable = computed(() => editor.value?.isActive("simpleTable") ?? false)
const visibleActions = computed(() =>
  isInTable.value
    ? actions.value.filter((action) => TEXT_ACTIONS.includes(action.key))
    : actions.value
)

watch(model, (value) => {
  if (!editor.value) return
  if (editor.value.getHTML() !== value) {
    editor.value.commands.setContent(value, { emitUpdate: false })
    if (mode.value === "markdown") readMarkdown()
  }
})

watch(
  () => props.editable,
  (editable) => {
    editor.value?.setEditable(editable)
  }
)

onMounted(() => {
  if (typeof window === "undefined") return
  window.addEventListener("scroll", handleViewportChange, true)
  window.addEventListener("resize", handleViewportChange)
})

onBeforeUnmount(() => {
  if (typeof window !== "undefined") {
    window.removeEventListener("scroll", handleViewportChange, true)
    window.removeEventListener("resize", handleViewportChange)
  }
  editor.value?.destroy()
})
</script>

<template>
  <div
    class="border-border-200 bg-surface w-full min-w-0 overflow-hidden rounded-(--ui-card-radius) border"
  >
    <div
      v-if="props.showModeSwitch"
      class="border-border-100 bg-surface-50/70 flex items-center justify-between gap-2 border-b px-2.5 py-1.5"
    >
      <tact-tab-strip
        size="sm"
        :model-value="mode"
        :options="modeOptions"
        @update:model-value="handleModeChange"
      />
      <span
        v-if="props.showWordCount"
        class="text-fg-500 hidden text-[11px] tabular-nums sm:inline"
      >
        {{ stats.words }} {{ editorText?.words ?? "words" }}
      </span>
    </div>

    <div
      v-if="props.editable && editor && mode === 'rich'"
      role="toolbar"
      :aria-label="editorText?.formatting ?? 'Formatting'"
      class="border-border-200 bg-surface-50 flex flex-wrap items-center gap-0.5 border-b px-2 py-1.5"
    >
      <tact-button
        v-for="action in visibleActions"
        :key="action.key"
        size="xs"
        :icon="action.icon"
        :aria-label="action.label"
        :title="action.label"
        :aria-pressed="action.active()"
        :color="action.active() ? 'primary' : 'neutral'"
        :variant="action.active() ? 'soft' : 'ghost'"
        @click="action.run"
      />
      <span
        class="bg-border-200 mx-1 h-4 w-px"
        aria-hidden="true"
      />
      <template v-if="isInTable">
        <tact-button
          v-for="action in tableActions"
          :key="action.key"
          size="xs"
          color="neutral"
          variant="ghost"
          :icon="action.icon"
          :aria-label="action.label"
          :title="action.label"
          @click="action.run"
        />
        <span
          class="bg-border-200 mx-1 h-4 w-px"
          aria-hidden="true"
        />
      </template>
      <tact-button
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="Undo2"
        :aria-label="editorText?.undo ?? 'Undo'"
        :title="editorText?.undo ?? 'Undo'"
        :disabled="!editor.can().undo()"
        @click="editor.chain().focus().undo().run()"
      />
      <tact-button
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="Redo2"
        :aria-label="editorText?.redo ?? 'Redo'"
        :title="editorText?.redo ?? 'Redo'"
        :disabled="!editor.can().redo()"
        @click="editor.chain().focus().redo().run()"
      />
    </div>

    <form
      v-if="activeInsertBar"
      class="border-border-200 bg-surface-50/70 flex flex-wrap items-center gap-2 border-b px-3 py-2"
      @submit.prevent="handleApplyInsert"
    >
      <tact-input
        v-model="insertUrl"
        size="sm"
        class="min-w-44 flex-1"
        :placeholder="
          activeInsertBar === 'link'
            ? (editorText?.linkPlaceholder ?? 'https://example.com')
            : (editorText?.imageUrlPlaceholder ?? 'Image URL')
        "
      />
      <tact-input
        v-if="activeInsertBar === 'image'"
        v-model="insertAlt"
        size="sm"
        class="w-36"
        :placeholder="editorText?.altPlaceholder ?? 'Alt text'"
      />
      <tact-button
        type="submit"
        size="xs"
      >
        {{ editorText?.apply ?? "Apply" }}
      </tact-button>
      <tact-button
        v-if="activeInsertBar === 'link' && editor?.isActive('link')"
        type="button"
        size="xs"
        color="danger"
        variant="soft"
        @click="removeLink"
      >
        {{ editorText?.removeLink ?? "Remove link" }}
      </tact-button>
      <tact-button
        type="button"
        size="xs"
        color="neutral"
        variant="ghost"
        @click="handleCancelInsert"
      >
        {{ editorText?.cancel ?? "Cancel" }}
      </tact-button>
    </form>

    <div
      ref="surfaceRef"
      class="tact-editor-prose relative p-4 text-sm text-fg"
      :style="{ minHeight: props.minHeight }"
    >
      <!-- Not on the server: hydrating a teleport to `body` can remove the whole app from the page -->
      <teleport
        v-if="editor"
        :to="portalTarget || 'body'"
      >
        <editor-bubble-menu
          v-if="bubblePos && mode === 'rich'"
          :editor="editor"
          :x="bubblePos.x"
          :y="bubblePos.y"
          @open-link="() => openInsertBar('link')"
        />

        <editor-slash-menu
          v-if="slashState && mode === 'rich'"
          :items="filteredSlash"
          :active-index="slashIndex"
          :x="slashState.x"
          :y="slashState.y"
          :placement="slashState.placement"
          @select="runSlashItem"
        />
      </teleport>

      <editor-content
        v-if="mode === 'rich'"
        :editor="editor"
      />

      <tact-textarea
        v-else-if="mode === 'markdown'"
        :model-value="markdownSource"
        :readonly="!props.editable"
        :aria-label="props.ariaLabel ?? editorText?.label ?? 'Rich text editor'"
        :rows="8"
        :placeholder="editorText?.markdownPlaceholder ?? 'Write Markdown...'"
        @update:model-value="handleMarkdownInput"
      />

      <div
        v-else
        class="tact-editor-prose"
        v-html="previewHtml"
      />
    </div>

    <div
      v-if="props.showWordCount"
      class="border-border-100 bg-surface-50/60 text-fg-500 flex items-center justify-between gap-2 border-t px-3 py-1.5 text-[11px]"
    >
      <span>
        {{
          mode === "rich"
            ? (editorText?.richHint ?? "Type / for commands · Select text for bubble menu")
            : modeLabel
        }}
      </span>
      <span class="tabular-nums">
        {{ stats.words }} {{ editorText?.words ?? "words" }} · {{ stats.chars }}
        {{ editorText?.chars ?? "chars" }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.tact-editor-prose :deep(h1) {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.25;
  margin-bottom: 0.6rem;
  color: var(--ui-fg-900);
}
.tact-editor-prose :deep(h2) {
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.3;
  margin-bottom: 0.5rem;
  color: var(--ui-fg-900);
}
.tact-editor-prose :deep(h3) {
  font-size: 1.05rem;
  font-weight: 600;
  line-height: 1.35;
  margin-bottom: 0.4rem;
  color: var(--ui-fg-900);
}
.tact-editor-prose :deep(:is(h4, h5, h6)) {
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.4;
  margin-bottom: 0.35rem;
  color: var(--ui-fg-900);
}
.tact-editor-prose :deep(:is(h5, h6)) {
  font-size: 0.875rem;
}
.tact-editor-prose :deep(h6) {
  color: var(--ui-fg-500);
}
.tact-editor-prose :deep(p) {
  margin-bottom: 0.5rem;
  line-height: 1.6;
}
.tact-editor-prose :deep(ul),
.tact-editor-prose :deep(ol) {
  padding-inline-start: 1.25rem;
  margin-bottom: 0.5rem;
}
.tact-editor-prose :deep(ul) {
  list-style-type: disc;
}
.tact-editor-prose :deep(ol) {
  list-style-type: decimal;
}
.tact-editor-prose :deep(ul[data-type="taskList"]) {
  list-style: none;
  padding-inline-start: 0;
}
.tact-editor-prose :deep(li[data-type="taskItem"]) {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin-bottom: 0.25rem;
}
.tact-editor-prose :deep(li[data-type="taskItem"][data-checked="true"] > .tact-task-content > p) {
  text-decoration: line-through;
  color: var(--ui-fg-500);
}
.tact-editor-prose :deep(.tact-task-checkbox input) {
  margin-top: 0.25rem;
  accent-color: var(--ui-primary);
}
.tact-editor-prose :deep(blockquote) {
  border-inline-start: 2px solid var(--ui-border-200);
  padding-inline-start: 0.75rem;
  color: var(--ui-fg-500);
  margin: 0.5rem 0;
}
.tact-editor-prose :deep(div[data-type="callout"]) {
  border-inline-start: 3px solid var(--ui-primary);
  background: color-mix(in srgb, var(--ui-primary-50) 70%, transparent);
  border-radius: var(--ui-radius-sm);
  padding: 0.5rem 0.75rem;
  margin: 0.5rem 0;
}
.tact-editor-prose :deep(a) {
  color: var(--ui-primary);
  text-decoration: underline;
}
.tact-editor-prose :deep(code) {
  background: var(--ui-surface-100);
  border-radius: var(--ui-radius-xs);
  padding: 0.125rem 0.375rem;
  font-family: ui-monospace, SFMono-Regular, monospace;
  font-size: 0.85em;
}
.tact-editor-prose :deep(pre) {
  background: var(--ui-surface-100);
  border-radius: var(--ui-radius-sm);
  padding: 0.75rem;
  overflow-x: auto;
  margin: 0.5rem 0;
}
.tact-editor-prose :deep(pre code) {
  background: transparent;
  padding: 0;
}
.tact-editor-prose :deep(.tact-editor-image) {
  max-width: 100%;
  border-radius: var(--ui-radius-md);
  margin: 0.5rem 0;
}
.tact-editor-prose :deep(.tact-editor-table) {
  width: 100%;
  border-collapse: collapse;
  margin: 0.5rem 0;
  font-size: 0.8125rem;
}
.tact-editor-prose :deep(.tact-editor-table th),
.tact-editor-prose :deep(.tact-editor-table td) {
  border: 1px solid var(--ui-border-200);
  padding: 0.375rem 0.625rem;
  text-align: start;
}
.tact-editor-prose :deep(.tact-editor-table th) {
  background: var(--ui-surface-50);
  font-weight: 600;
}
</style>
