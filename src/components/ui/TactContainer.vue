<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { cn } from "../../lib/cn"

const SIZE_MAP = {
  sm: "max-w-2xl",
  md: "max-w-4xl",
  lg: "max-w-5xl",
  xl: "max-w-7xl",
  full: "max-w-none"
} as const

const props = withDefaults(
  defineProps<{
    size?: keyof typeof SIZE_MAP
    padded?: boolean
    class?: HTMLAttributes["class"]
  }>(),
  {
    size: "lg",
    padded: false,
    class: undefined
  }
)
</script>

<template>
  <div
    :class="
      cn(
        'text-fg selection:bg-primary/20 mx-auto flex min-h-0 w-full flex-1 flex-col',
        SIZE_MAP[props.size],
        props.padded && 'px-4 sm:px-6',
        props.class
      )
    "
  >
    <slot />
  </div>
</template>
