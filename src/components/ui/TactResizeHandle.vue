<script setup lang="ts">
import { type HTMLAttributes, onBeforeUnmount, onMounted } from "vue"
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

let resizing = false
let startPos = 0

const currentPosition = (event: MouseEvent) =>
  props.orientation === "vertical" ? event.clientX : event.clientY

const handleMove = (event: MouseEvent) => {
  if (!resizing) return
  event.preventDefault()
  emit("resize", currentPosition(event) - startPos)
}

const handleEnd = () => {
  if (!resizing) return
  resizing = false
  document.body.style.cursor = ""
  document.body.style.userSelect = ""
  emit("resizeEnd")
}

const handleStart = (event: MouseEvent) => {
  if (props.disabled) return
  event.preventDefault()
  resizing = true
  startPos = currentPosition(event)
  document.body.style.cursor = props.orientation === "vertical" ? "col-resize" : "row-resize"
  document.body.style.userSelect = "none"
  emit("resizeStart")
}

onMounted(() => {
  window.addEventListener("mousemove", handleMove, { passive: false })
  window.addEventListener("mouseup", handleEnd)
})

onBeforeUnmount(() => {
  window.removeEventListener("mousemove", handleMove)
  window.removeEventListener("mouseup", handleEnd)
  if (resizing) {
    document.body.style.cursor = ""
    document.body.style.userSelect = ""
  }
})
</script>

<template>
  <div
    :class="
      cn(
        'group relative z-10 shrink-0 touch-none transition-colors',
        props.orientation === 'vertical'
          ? 'hover:bg-primary/40 -mr-0.5 h-full w-1 cursor-col-resize'
          : 'hover:bg-primary/40 -mt-0.5 h-1 w-full cursor-row-resize',
        props.class
      )
    "
    @mousedown="handleStart"
  />
</template>
