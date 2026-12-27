<script setup lang="ts">
import { ContextMenuContent, ContextMenuPortal, ContextMenuRoot, ContextMenuTrigger } from "reka-ui"
import { useUiParts } from "../../composables/useUiParts"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import type { UiDropdownItem, UiParts } from "../../types"
import ContextMenuItems from "./ContextMenuItems.vue"

const props = defineProps<{
  items: UiDropdownItem[]
  label: string
  disabled?: boolean
  ui?: UiParts<"ContextMenu">
}>()
const emit = defineEmits<{ select: [value: string] }>()
const part = useUiParts("ContextMenu", props)
const handleSelect = (value: string) => emit("select", value)
const handleKey = (event: KeyboardEvent) => {
  if (props.disabled || !(event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")))
    return
  const target = event.currentTarget
  if (!(target instanceof HTMLElement)) return
  event.preventDefault()
  const bounds = target.getBoundingClientRect()
  target.dispatchEvent(
    new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      clientX: bounds.left + 8,
      clientY: bounds.bottom
    })
  )
}
const panel =
  "z-(--ui-z-dropdown) min-w-44 max-w-[calc(100vw-2rem)] max-h-(--reka-popper-available-height) overflow-auto rounded-(--ui-dropdown-radius) border border-border-200 bg-surface p-1 shadow-3"
</script>
<template>
  <context-menu-root @update:open="initFocusModality">
    <context-menu-trigger
      as="div"
      role="group"
      :aria-label="props.label"
      :disabled="props.disabled"
      :tabindex="props.disabled ? -1 : 0"
      :class="
        part(
          'root',
          part(
            'trigger',
            'block w-full rounded-(--ui-card-radius) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
            !props.disabled && 'cursor-context-menu'
          )
        )
      "
      @keydown="handleKey"
    >
      <slot>{{ props.label }}</slot>
    </context-menu-trigger>
    <context-menu-portal>
      <context-menu-content
        data-ui-panel="dropdown"
        :aria-label="props.label"
        :collision-padding="12"
        :class="part('content', panel)"
        @close-auto-focus="preventPointerCloseAutoFocus"
      >
        <context-menu-items
          :items="props.items"
          :panel="part('content', panel)"
          :item-class="part('item')"
          @select="handleSelect"
        />
      </context-menu-content>
    </context-menu-portal>
  </context-menu-root>
</template>
