<script setup lang="ts">
import { MiniMap } from "@xyflow/vue"

const props = withDefaults(
  defineProps<{
    width?: number
    height?: number
    pannable?: boolean
    zoomable?: boolean
    position?: "top-left" | "top-right" | "bottom-left" | "bottom-right"
  }>(),
  { width: 144, height: 96, pannable: true, zoomable: true, position: "bottom-right" }
)
</script>
<template>
  <mini-map
    v-bind="props"
    class="overflow-hidden rounded-(--ui-radius-md) border border-border-200"
    bg-color="var(--ui-surface)"
    node-color="var(--ui-primary-500)"
    mask-color="color-mix(in srgb, var(--ui-surface-100) 70%, transparent)"
  />
</template>
