<script setup lang="ts">
import type { Component } from "vue"

const props = withDefaults(
  defineProps<{
    icon: Component
    size?: number
    strokeWidth?: number
  }>(),
  {
    size: 18,
    strokeWidth: undefined
  }
)
</script>

<template>
  <div class="inline-flex shrink-0 items-center justify-center">
    <component
      :is="props.icon"
      :size="props.size"
      :stroke-width="props.strokeWidth ?? 'var(--ui-icon-stroke,1.8)'"
      :style="{
        width: 'calc(' + props.size + 'px * var(--ui-icon-scale,1))',
        height: 'calc(' + props.size + 'px * var(--ui-icon-scale,1))',
        fill: 'var(--ui-icon-fill,none)'
      }"
    />
  </div>
</template>
