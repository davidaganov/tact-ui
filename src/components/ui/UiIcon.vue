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
    strokeWidth: 1.8
  }
)
</script>

<template>
  <div class="inline-flex shrink-0 items-center justify-center">
    <component
      :is="props.icon"
      :size="props.size"
      :stroke-width="props.strokeWidth"
    />
  </div>
</template>
