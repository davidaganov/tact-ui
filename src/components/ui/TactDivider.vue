<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { cn } from "../../lib/cn"

const props = withDefaults(
  defineProps<{
    orientation?: "horizontal" | "vertical"
    label?: string
    class?: HTMLAttributes["class"]
  }>(),
  {
    orientation: "horizontal",
    label: undefined,
    class: undefined
  }
)
</script>

<template>
  <div
    v-if="props.orientation === 'vertical'"
    role="separator"
    aria-orientation="vertical"
    :class="cn('bg-border-200 inline-block w-px self-stretch', props.class)"
  />
  <div
    v-else-if="props.label || $slots.default"
    role="separator"
    aria-orientation="horizontal"
    :class="cn('flex items-center gap-3', props.class)"
  >
    <span class="bg-border-200 h-px flex-1" />
    <span class="text-fg-500 text-xs font-medium whitespace-nowrap">
      <slot>{{ props.label }}</slot>
    </span>
    <span class="bg-border-200 h-px flex-1" />
  </div>
  <hr
    v-else
    :class="cn('border-border-200 border-0 border-t', props.class)"
  />
</template>
