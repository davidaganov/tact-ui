<script setup lang="ts">
import { computed } from "vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { cn } from "../../lib/cn"

const props = withDefaults(
  defineProps<{
    size?: number
    class?: string
    ariaLabel?: string
  }>(),
  {
    size: 64,
    class: undefined,
    ariaLabel: undefined
  }
)

const { messages } = useUiKitConfig()

const resolvedAriaLabel = computed(() => props.ariaLabel ?? messages.value.common.loading)
</script>

<template>
  <div
    role="status"
    :aria-label="resolvedAriaLabel"
    :class="
      cn(
        'aspect-square shrink-0 animate-spin rounded-full border-4 border-primary/20 border-t-primary',
        props.class
      )
    "
    :style="{ width: `${props.size}px`, height: `${props.size}px` }"
  />
</template>
