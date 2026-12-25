<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { cn } from "../../../lib/cn"

const props = withDefaults(
  defineProps<{
    class?: HTMLAttributes["class"]
    padded?: boolean
    bordered?: boolean
  }>(),
  {
    class: undefined,
    padded: true,
    bordered: true
  }
)
</script>

<template>
  <div
    :class="
      cn(
        'flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center',
        props.bordered && 'border-border-200 border-b',
        props.padded ? 'p-4' : 'px-4 py-3',
        props.class
      )
    "
  >
    <slot />
    <div class="hidden flex-1 md:block" />
    <slot name="trailing" />
  </div>
</template>
