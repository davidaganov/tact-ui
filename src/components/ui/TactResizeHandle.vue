<script setup lang="ts">
import {
  computed,
  type HTMLAttributes,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useTemplateRef
} from "vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { cn } from "../../lib/cn"

const KEY_STEP = 10
const LARGE_KEY_STEP = 50

const props = defineProps<{
  orientation: "horizontal" | "vertical"
  disabled?: boolean
  class?: HTMLAttributes["class"]
}>()

const emit = defineEmits<{
  resizeStart: []
  /** The distance in pixels since `resizeStart` */
  resize: [deltaPx: number]
  resizeEnd: []
}>()

const { messages } = useUiKitConfig()
const handle = useTemplateRef<HTMLElement>("handle")
const isVertical = computed(() => props.orientation === "vertical")

// A separator that can be focused has to tell its position, here in percent of the container
const position = ref<number>()

const updatePosition = () => {
  const box = handle.value?.getBoundingClientRect()
  const area = handle.value?.parentElement?.getBoundingClientRect()
  if (!box || !area) return
  const [offset, range] = isVertical.value
    ? [box.left - area.left, area.width - box.width]
    : [box.top - area.top, area.height - box.height]
  position.value = range > 0 ? Math.round(Math.min(Math.max(offset / range, 0), 1) * 100) : 0
}

const resize = (deltaPx: number) => {
  emit("resize", deltaPx)
  void nextTick(updatePosition)
}

let activePointer: number | undefined
let startPos = 0

const currentPosition = (event: PointerEvent) => (isVertical.value ? event.clientX : event.clientY)

// Safari does not know `userSelect`. There `@mousedown.prevent` keeps the text from being selected.
const setPageStyle = (cursor: string, userSelect: string) => {
  document.body.style.cursor = cursor
  document.body.style.userSelect = userSelect
}

const handlePointerDown = (event: PointerEvent) => {
  if (props.disabled || activePointer !== undefined || event.button !== 0) return
  activePointer = event.pointerId
  startPos = currentPosition(event)
  try {
    // The moves keep coming when the pointer is ahead of the handle or above an iframe
    handle.value?.setPointerCapture(event.pointerId)
  } catch {
    // Ignore synthetic events without an active pointer
  }
  setPageStyle(isVertical.value ? "col-resize" : "row-resize", "none")
  emit("resizeStart")
}

const handlePointerMove = (event: PointerEvent) => {
  if (event.pointerId === activePointer) resize(currentPosition(event) - startPos)
}

const handlePointerEnd = (event: PointerEvent) => {
  if (event.pointerId !== activePointer) return
  activePointer = undefined
  setPageStyle("", "")
  emit("resizeEnd")
}

const handleKeydown = (event: KeyboardEvent) => {
  if (props.disabled) return
  const [back, forward] = isVertical.value ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"]
  if (event.key !== back && event.key !== forward) return
  event.preventDefault()
  const step = event.shiftKey ? LARGE_KEY_STEP : KEY_STEP
  emit("resizeStart")
  resize(event.key === back ? -step : step)
  emit("resizeEnd")
}

onMounted(updatePosition)
onBeforeUnmount(() => {
  if (activePointer !== undefined) setPageStyle("", "")
})
</script>

<template>
  <div
    ref="handle"
    role="separator"
    :aria-orientation="props.orientation"
    :aria-label="messages.common.resize"
    :aria-valuenow="props.disabled ? undefined : position"
    :aria-disabled="props.disabled || undefined"
    :tabindex="props.disabled ? undefined : 0"
    :class="
      cn(
        'group relative z-10 shrink-0 touch-none outline-none transition-colors pointer-coarse:before:absolute',
        isVertical
          ? '-mr-0.5 h-full w-1 pointer-coarse:before:-inset-x-2.5 pointer-coarse:before:inset-y-0'
          : '-mt-0.5 h-1 w-full pointer-coarse:before:inset-x-0 pointer-coarse:before:-inset-y-2.5',
        !props.disabled && 'hover:bg-primary/40 focus-visible:bg-primary',
        !props.disabled && (isVertical ? 'cursor-col-resize' : 'cursor-row-resize'),
        props.class
      )
    "
    @mousedown.prevent
    @pointerdown="handlePointerDown"
    @pointermove="handlePointerMove"
    @pointerup="handlePointerEnd"
    @pointercancel="handlePointerEnd"
    @lostpointercapture="handlePointerEnd"
    @keydown="handleKeydown"
    @focus="updatePosition"
  />
</template>
