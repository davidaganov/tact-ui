<script setup lang="ts">
import { ref, watch } from "vue"
import { Maximize2, Minus, Plus, RotateCcw, X } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"

const props = defineProps<{
  url: string
  title: string
  description?: string
  zoomable: boolean
  expanded: boolean
  expandable: boolean
  exportable: boolean
  height: string
  ru: boolean
}>()
defineEmits<{ expand: []; save: [format: "svg" | "png"] }>()
const zoom = ref(1),
  offsetX = ref(0),
  y = ref(0)
const reset = () => {
  zoom.value = 1
  offsetX.value = y.value = 0
}
watch(() => [props.url, props.zoomable], reset)
const change = (delta: number) => {
  zoom.value = Math.max(0.25, Math.min(6, zoom.value + delta))
}
let drag: { id: number; x: number; y: number } | undefined
function down(e: PointerEvent) {
  if (!props.zoomable || e.button !== 0) return
  const el = e.currentTarget as HTMLElement
  el.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX - offsetX.value, y: e.clientY - y.value }
}
function move(e: PointerEvent) {
  if (drag?.id !== e.pointerId) return
  offsetX.value = e.clientX - drag.x
  y.value = e.clientY - drag.y
}
function key(e: KeyboardEvent) {
  if (!props.zoomable) return
  switch (e.key) {
    case "+":
    case "=":
      change(0.25)
      break
    case "-":
      change(-0.25)
      break
    case "0":
      reset()
      break
    case "ArrowLeft":
      offsetX.value -= 24
      break
    case "ArrowRight":
      offsetX.value += 24
      break
    case "ArrowUp":
      y.value -= 24
      break
    case "ArrowDown":
      y.value += 24
      break
    default:
      return
  }
  e.preventDefault()
}
</script>
<template>
  <div class="rounded-lg border border-border-200 bg-surface text-fg overflow-hidden">
    <div class="flex flex-wrap items-center gap-1 border-b border-border-200 p-2">
      <strong class="me-auto px-2 text-sm">{{ title }}</strong>
      <template v-if="zoomable">
        <tact-button
          icon-only
          size="xs"
          variant="ghost"
          color="neutral"
          :aria-label="ru ? 'Уменьшить' : 'Zoom out'"
          @click="change(-0.25)"
        >
          <minus :size="16" />
        </tact-button>
        <span class="text-xs tabular-nums">{{ Math.round(zoom * 100) }}%</span>
        <tact-button
          icon-only
          size="xs"
          variant="ghost"
          color="neutral"
          :aria-label="ru ? 'Увеличить' : 'Zoom in'"
          @click="change(0.25)"
        >
          <plus :size="16" />
        </tact-button>
        <tact-button
          icon-only
          size="xs"
          variant="ghost"
          color="neutral"
          :aria-label="ru ? 'Сбросить' : 'Reset view'"
          @click="reset"
        >
          <rotate-ccw :size="16" />
        </tact-button>
      </template>
      <template v-if="exportable">
        <tact-button
          v-for="format in ['svg', 'png'] as const"
          :key="format"
          variant="ghost"
          color="neutral"
          size="xs"
          @click="$emit('save', format)"
        >
          {{ format.toUpperCase() }}
        </tact-button>
      </template>
      <tact-button
        v-if="expandable || expanded"
        icon-only
        size="xs"
        variant="ghost"
        color="neutral"
        :aria-label="expanded ? (ru ? 'Закрыть' : 'Close') : ru ? 'Развернуть' : 'Expand'"
        @click="$emit('expand')"
      >
        <x
          v-if="expanded"
          :size="16"
        />
        <maximize2
          v-else
          :size="16"
        />
      </tact-button>
    </div>
    <!-- The named pan/zoom region uses pointer capture and matching keyboard shortcuts. -->
    <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -->
    <div
      data-diagram-view
      :style="{ height: expanded ? '70dvh' : height }"
      class="overflow-hidden p-4 focus-visible:outline-primary"
      :class="zoomable && 'touch-none cursor-grab active:cursor-grabbing'"
      :tabindex="zoomable ? 0 : undefined"
      role="group"
      :aria-label="title"
      @keydown="key"
      @pointerdown="down"
      @pointermove="move"
      @lostpointercapture="drag = undefined"
    >
      <img
        draggable="false"
        class="pointer-events-none size-full object-contain"
        :src="url"
        :alt="description || title"
        :style="{ transform: 'translate(' + offsetX + 'px,' + y + 'px) scale(' + zoom + ')' }"
      />
    </div>
  </div>
</template>
