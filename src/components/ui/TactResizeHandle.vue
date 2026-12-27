<script setup lang="ts">
import { type HTMLAttributes } from "vue"
import { cn } from "../../lib/cn"

const props = defineProps<{
  orientation: "horizontal" | "vertical"
  disabled?: boolean
  class?: HTMLAttributes["class"]
}>()

const emit = defineEmits<{
  resizeStart: []
  resize: [deltaPx: number]
  resizeEnd: []
}>()

let activePointer: number | undefined
let startPos = 0

const currentPosition = (event: PointerEvent) =>
  props.orientation === "vertical" ? event.clientX : event.clientY

const handleMove = (event: PointerEvent) => {
  if (event.pointerId !== activePointer || props.disabled) return
  emit("resize", currentPosition(event) - startPos)
}

const handleEnd = (event: PointerEvent) => {
  if (event.pointerId !== activePointer) return
  activePointer = undefined
  emit("resizeEnd")
}

const handleStart = (event: PointerEvent) => {
  if (props.disabled || event.button !== 0 || activePointer !== undefined) return
  if (!(event.currentTarget instanceof HTMLElement)) return

  event.currentTarget.setPointerCapture(event.pointerId)
  activePointer = event.pointerId
  startPos = currentPosition(event)
  emit("resizeStart")
}

const handleKeydown = (event: KeyboardEvent) => {
  if (props.disabled || activePointer !== undefined) return
  const [decrease, increase] =
    props.orientation === "vertical" ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"]
  if (event.key !== decrease && event.key !== increase) return

  event.preventDefault()
  const step = event.shiftKey ? 24 : 4
  emit("resizeStart")
  emit("resize", event.key === decrease ? -step : step)
  emit("resizeEnd")
}
</script>

<template>
  <div
    role="separator"
    :aria-orientation="props.orientation"
    :aria-disabled="props.disabled || undefined"
    :tabindex="props.disabled ? undefined : 0"
    :class="
      cn(
        'group relative z-10 shrink-0 touch-none select-none transition-colors duration-fast focus-visible:bg-primary focus-visible:outline-primary aria-disabled:cursor-not-allowed',
        props.orientation === 'vertical'
          ? 'hover:bg-primary/40 -mr-0.5 h-full w-1 cursor-col-resize pointer-coarse:w-4'
          : 'hover:bg-primary/40 -mt-0.5 h-1 w-full cursor-row-resize pointer-coarse:h-4',
        props.class
      )
    "
    @pointerdown="handleStart"
    @pointermove="handleMove"
    @pointerup="handleEnd"
    @pointercancel="handleEnd"
    @lostpointercapture="handleEnd"
    @keydown="handleKeydown"
  />
</template>
