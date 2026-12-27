<script setup lang="ts">
import { computed } from "vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { cn } from "../../lib/cn"

const props = withDefaults(
  defineProps<{
    class?: string
    value?: number | null
    max?: number
    height?: string
    ariaLabel?: string
  }>(),
  {
    class: "",
    value: null,
    max: 100,
    height: "h-0.5",
    ariaLabel: undefined
  }
)

const { messages } = useUiKitConfig()

const resolvedAriaLabel = computed(() => props.ariaLabel ?? messages.value.common.loading)
const maximum = computed(() => (Number.isFinite(props.max) && props.max > 0 ? props.max : 100))
const current = computed(() =>
  props.value != null && Number.isFinite(props.value)
    ? Math.min(maximum.value, Math.max(0, props.value))
    : undefined
)
</script>

<template>
  <div
    role="progressbar"
    :aria-valuemin="current === undefined ? undefined : 0"
    :aria-valuemax="current === undefined ? undefined : maximum"
    :aria-valuenow="current"
    :aria-label="resolvedAriaLabel"
    :class="cn('relative w-full overflow-hidden bg-primary-100/60', props.height, props.class)"
  >
    <div
      v-if="current !== undefined"
      class="h-full rounded-[inherit] bg-primary motion-safe:transition-[width]"
      :style="{ width: (current / maximum) * 100 + '%' }"
    />
    <div
      v-else
      class="progress-indeterminate-bar absolute top-0 bottom-0 rounded-[inherit] bg-linear-to-r from-primary-300 via-primary-400 to-primary-500"
    />
  </div>
</template>

<style scoped>
.progress-indeterminate-bar {
  animation: progress-bar-sweep 1.6s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}

@keyframes progress-bar-sweep {
  0% {
    left: -40%;
    width: 40%;
  }
  50% {
    left: 30%;
    width: 60%;
  }
  100% {
    left: 100%;
    width: 40%;
  }
}
@media (prefers-reduced-motion: reduce) {
  .progress-indeterminate-bar {
    animation: none;
    width: 100%;
  }
}
</style>
