<script setup lang="ts">
import { cn } from "../../lib/cn"

const props = withDefaults(
  defineProps<{
    padding?: boolean
    class?: string
  }>(),
  {
    padding: true,
    class: undefined
  }
)
</script>

<template>
  <div
    :class="
      cn(
        'shrink-0 overflow-hidden rounded-xl border border-border-200 bg-surface/95 shadow-2 backdrop-blur',
        props.padding && 'p-4 sm:p-6',
        props.class
      )
    "
  >
    <slot />
  </div>
</template>
