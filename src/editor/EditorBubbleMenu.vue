<script setup lang="ts">
import type { Editor } from "@tiptap/vue-3"
import { computed } from "vue"
import { Bold, Code, Italic, Link2, Strikethrough, Underline } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"

const props = defineProps<{
  editor: Editor
  x: number
  y: number
}>()

const { messages } = useAddonConfig("editor", translations)
const text = computed(() => messages.value.editor)

const emit = defineEmits<{
  "open-link": []
}>()

const handleBold = () => props.editor.chain().focus().toggleBold().run()
const handleItalic = () => props.editor.chain().focus().toggleItalic().run()
const handleUnderline = () => props.editor.chain().focus().toggleUnderline().run()
const handleStrike = () => props.editor.chain().focus().toggleStrike().run()
const handleCode = () => props.editor.chain().focus().toggleCode().run()
const handleLink = () => emit("open-link")
</script>

<template>
  <div
    role="toolbar"
    :aria-label="text?.selectionFormatting ?? 'Selection formatting'"
    data-ui-panel="dropdown"
    class="border-border-200 bg-surface pointer-events-auto fixed z-(--ui-z-popover) flex -translate-x-1/2 -translate-y-full items-center gap-0.5 rounded-(--ui-dropdown-radius) border p-1 shadow-3"
    :style="{ left: `${props.x}px`, top: `${props.y}px` }"
    data-editor-bubble-menu
    data-dismissable-layer
    @mousedown.prevent
  >
    <tact-button
      size="xs"
      :icon="Bold"
      :aria-label="text?.bold ?? 'Bold'"
      :title="text?.bold ?? 'Bold'"
      :color="props.editor.isActive('bold') ? 'primary' : 'neutral'"
      :variant="props.editor.isActive('bold') ? 'soft' : 'ghost'"
      @click="handleBold"
    />
    <tact-button
      size="xs"
      :icon="Italic"
      :aria-label="text?.italic ?? 'Italic'"
      :title="text?.italic ?? 'Italic'"
      :color="props.editor.isActive('italic') ? 'primary' : 'neutral'"
      :variant="props.editor.isActive('italic') ? 'soft' : 'ghost'"
      @click="handleItalic"
    />
    <tact-button
      size="xs"
      :icon="Underline"
      :aria-label="text?.underline ?? 'Underline'"
      :title="text?.underline ?? 'Underline'"
      :color="props.editor.isActive('underline') ? 'primary' : 'neutral'"
      :variant="props.editor.isActive('underline') ? 'soft' : 'ghost'"
      @click="handleUnderline"
    />
    <tact-button
      size="xs"
      :icon="Strikethrough"
      :aria-label="text?.strikethrough ?? 'Strikethrough'"
      :title="text?.strikethrough ?? 'Strikethrough'"
      :color="props.editor.isActive('strike') ? 'primary' : 'neutral'"
      :variant="props.editor.isActive('strike') ? 'soft' : 'ghost'"
      @click="handleStrike"
    />
    <tact-button
      size="xs"
      :icon="Code"
      :aria-label="text?.inlineCode ?? 'Inline code'"
      :title="text?.inlineCode ?? 'Inline code'"
      :color="props.editor.isActive('code') ? 'primary' : 'neutral'"
      :variant="props.editor.isActive('code') ? 'soft' : 'ghost'"
      @click="handleCode"
    />
    <tact-button
      size="xs"
      :icon="Link2"
      :aria-label="text?.addLink ?? 'Add link'"
      :title="text?.addLink ?? 'Add link'"
      :color="props.editor.isActive('link') ? 'primary' : 'neutral'"
      :variant="props.editor.isActive('link') ? 'soft' : 'ghost'"
      @click="handleLink"
    />
  </div>
</template>
