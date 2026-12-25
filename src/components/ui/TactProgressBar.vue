<script setup lang="ts">
import { computed } from "vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { cn } from "../../lib/cn"

const props = withDefaults(
  defineProps<{
    class?: string
    height?: string
    ariaLabel?: string
  }>(),
  {
    class: "",
    height: "h-0.5",
    ariaLabel: undefined
  }
)

const { messages } = useUiKitConfig()

const resolvedAriaLabel = computed(() => props.ariaLabel ?? messages.value.common.loading)
</script>

<template>
  <div
    role="progressbar"
    :aria-label="resolvedAriaLabel"
    :class="cn('relative w-full overflow-hidden bg-primary-100/60', props.height, props.class)"
  >
    <div
      class="progress-indeterminate-bar absolute top-0 bottom-0 rounded-full bg-linear-to-r from-primary-300 via-primary-400 to-primary-500"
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
</style>
