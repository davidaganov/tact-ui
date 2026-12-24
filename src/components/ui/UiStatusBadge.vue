<script setup lang="ts">
import { computed } from "vue"
import { cn } from "../../lib/cn"
import type { StatusBadgeSize, StatusBadgeVariant } from "../../types"

const VARIANT_STYLES: Record<StatusBadgeVariant, { dot: string; bg: string; text: string }> = {
  success: {
    dot: "bg-success",
    bg: "bg-success-light",
    text: "text-success-on"
  },
  warning: {
    dot: "bg-warning",
    bg: "bg-warning-50",
    text: "text-warning-on"
  },
  danger: {
    dot: "bg-danger",
    bg: "bg-danger-light",
    text: "text-danger"
  },
  neutral: {
    dot: "bg-gray-400",
    bg: "bg-surface-200",
    text: "text-fg-500"
  },
  primary: {
    dot: "bg-primary-500",
    bg: "bg-primary-100",
    text: "text-primary-500"
  }
}

const props = withDefaults(
  defineProps<{
    label: string
    variant?: StatusBadgeVariant
    size?: StatusBadgeSize
  }>(),
  {
    variant: "neutral",
    size: "md"
  }
)

const config = computed(() => VARIANT_STYLES[props.variant])

const sizeClasses = computed(() => {
  return props.size === "sm" ? "px-2 py-0.5 text-[10px] leading-[1.2]" : "px-2.5 py-1 text-label-sm"
})
</script>

<template>
  <span
    :class="
      cn(
        'inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap',
        config.bg,
        config.text,
        sizeClasses
      )
    "
  >
    <span :class="cn('size-1.5 shrink-0 rounded-full', config.dot)" />
    {{ props.label }}
  </span>
</template>
