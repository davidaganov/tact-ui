<script setup lang="ts">
import { computed, type HTMLAttributes } from "vue"
import { cn } from "../../lib/cn"

const FIT_CLASSES = {
  cover: "[&>img]:object-cover [&>video]:object-cover",
  contain: "[&>img]:object-contain [&>video]:object-contain",
  fill: "[&>img]:object-fill [&>video]:object-fill"
} as const

const props = withDefaults(
  defineProps<{
    ratio?: number
    fit?: keyof typeof FIT_CLASSES
    rounded?: boolean
    class?: HTMLAttributes["class"]
  }>(),
  {
    ratio: 16 / 9,
    fit: "cover",
    rounded: true,
    class: undefined
  }
)

const safeRatio = computed(() =>
  Number.isFinite(props.ratio) && props.ratio > 0 ? props.ratio : 1
)
</script>

<template>
  <div
    :class="
      cn(
        'bg-surface-100 relative w-full overflow-hidden [&>img]:size-full [&>video]:size-full',
        FIT_CLASSES[props.fit],
        props.rounded && 'rounded-(--ui-card-radius)',
        props.class
      )
    "
    :style="{ aspectRatio: String(safeRatio) }"
  >
    <slot>
      <div class="text-fg-500 flex size-full items-center justify-center text-sm">
        <slot name="fallback" />
      </div>
    </slot>
  </div>
</template>
