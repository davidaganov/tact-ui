<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue"
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from "reka-ui"
import { useEventListener } from "@vueuse/core"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import TactButton from "./TactButton.vue"

const props = defineProps<{ label: string }>()
const open = ref(false)
const pinned = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
const cancelTimer = () => clearTimeout(timer)
const show = () => {
  cancelTimer()
  open.value = true
}
const enter = (event: PointerEvent) => {
  if (event.pointerType === "mouse") show()
}
const leave = () => {
  cancelTimer()
  if (!pinned.value)
    timer = setTimeout(() => {
      open.value = false
    }, 180)
}
const click = (event: MouseEvent) => {
  event.preventDefault()
  cancelTimer()
  pinned.value = !pinned.value
  open.value = pinned.value
}
let suppressFocus = false
const focus = () => {
  if (!suppressFocus) show()
}
const update = (next: boolean) => {
  if (!next) {
    suppressFocus = true
    setTimeout(() => {
      suppressFocus = false
    }, 0)
  }
  open.value = next
  if (!next) pinned.value = false
}
const autofocus = (event: Event) => {
  if (!pinned.value) event.preventDefault()
}
useEventListener("keydown", (event) => {
  if (open.value && !pinned.value && event.key === "Escape") {
    cancelTimer()
    update(false)
  }
})
const closeFocus = (event: Event) => {
  preventPointerCloseAutoFocus(event)
  if (!pinned.value) event.preventDefault()
}
onBeforeUnmount(cancelTimer)
</script>
<template>
  <popover-root
    :open="open"
    @update:open="update"
  >
    <popover-trigger as-child>
      <tact-button
        variant="outline"
        @pointerenter="enter"
        @pointerleave="leave"
        @focus="focus"
        @blur="leave"
        @pointerdown="initFocusModality"
        @click="click"
      >
        {{ props.label }}
      </tact-button>
    </popover-trigger>
    <popover-portal>
      <popover-content
        data-ui-panel="dropdown"
        :aria-label="props.label"
        :side-offset="4"
        class="z-(--ui-z-popover) w-64 max-h-(--reka-popper-available-height) overflow-auto wrap-anywhere rounded-(--ui-dropdown-radius) border border-border-200 bg-surface p-4 text-sm text-fg shadow-3"
        @pointerenter="enter"
        @pointerleave="leave"
        @open-auto-focus="autofocus"
        @close-auto-focus="closeFocus"
      >
        <slot />
      </popover-content>
    </popover-portal>
  </popover-root>
</template>
