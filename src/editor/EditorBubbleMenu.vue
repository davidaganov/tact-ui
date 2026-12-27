<script setup lang="ts">
import type { Editor } from "@tiptap/vue-3"
import { Bold, Code, Italic, Link2, Strikethrough, Underline } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"

const props = defineProps<{
  editor: Editor
  x: number
  y: number
}>()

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
    aria-label="Selection formatting"
    class="border-border-200 bg-surface fixed z-60 flex -translate-x-1/2 -translate-y-full items-center gap-0.5 rounded-(--ui-radius-md) border p-1 shadow-3"
    :style="{ left: `${props.x}px`, top: `${props.y}px` }"
    data-editor-bubble-menu
    @mousedown.prevent
  >
    <tact-button
      size="xs"
      :icon="Bold"
      aria-label="Bold"
      title="Bold"
      :color="props.editor.isActive('bold') ? 'primary' : 'neutral'"
      :variant="props.editor.isActive('bold') ? 'soft' : 'ghost'"
      @click="handleBold"
    />
    <tact-button
      size="xs"
      :icon="Italic"
      aria-label="Italic"
      title="Italic"
      :color="props.editor.isActive('italic') ? 'primary' : 'neutral'"
      :variant="props.editor.isActive('italic') ? 'soft' : 'ghost'"
      @click="handleItalic"
    />
    <tact-button
      size="xs"
      :icon="Underline"
      aria-label="Underline"
      title="Underline"
      :color="props.editor.isActive('underline') ? 'primary' : 'neutral'"
      :variant="props.editor.isActive('underline') ? 'soft' : 'ghost'"
      @click="handleUnderline"
    />
    <tact-button
      size="xs"
      :icon="Strikethrough"
      aria-label="Strikethrough"
      title="Strikethrough"
      :color="props.editor.isActive('strike') ? 'primary' : 'neutral'"
      :variant="props.editor.isActive('strike') ? 'soft' : 'ghost'"
      @click="handleStrike"
    />
    <tact-button
      size="xs"
      :icon="Code"
      aria-label="Inline code"
      title="Inline code"
      :color="props.editor.isActive('code') ? 'primary' : 'neutral'"
      :variant="props.editor.isActive('code') ? 'soft' : 'ghost'"
      @click="handleCode"
    />
    <tact-button
      size="xs"
      :icon="Link2"
      aria-label="Add link"
      title="Add link"
      :color="props.editor.isActive('link') ? 'primary' : 'neutral'"
      :variant="props.editor.isActive('link') ? 'soft' : 'ghost'"
      @click="handleLink"
    />
  </div>
</template>
