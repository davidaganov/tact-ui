<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { cn } from "../../lib/cn"

const props = withDefaults(
  defineProps<{
    size?: "xs" | "sm"
    variant?: "outline" | "soft"
    class?: HTMLAttributes["class"]
  }>(),
  {
    size: "sm",
    variant: "outline",
    class: undefined
  }
)
</script>

<template>
  <kbd
    :class="
      cn(
        'text-fg-500 inline-flex items-center justify-center gap-0.5 rounded-(--ui-radius-xs) font-mono leading-none font-medium whitespace-nowrap select-none',
        props.variant === 'soft'
          ? 'bg-surface-200 border border-transparent'
          : 'border-border-200 bg-surface-100 border shadow-1',
        props.size === 'xs' ? 'min-h-4 px-1 text-[10px]' : 'min-h-5 px-1.5 text-[11px]',
        props.class
      )
    "
  >
    <slot />
  </kbd>
</template>
