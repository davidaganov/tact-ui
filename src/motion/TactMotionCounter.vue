<script setup lang="ts">
import { animate } from "motion-v"
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { useUiKitConfig } from "../composables/useUiKitConfig"

const props = withDefaults(
  defineProps<{
    value: number
    prefix?: string
    suffix?: string
    decimals?: number
    duration?: number
    label?: string
  }>(),
  {
    prefix: "",
    suffix: "",
    decimals: 0,
    duration: 0.7,
    label: undefined
  }
)

const { locale } = useUiKitConfig()
const displayValue = ref(props.value)
let stopAnimation: (() => void) | null = null

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)

const formatted = computed(() => {
  const formatter = new Intl.NumberFormat(locale.value.code || "en-US", {
    minimumFractionDigits: props.decimals,
    maximumFractionDigits: props.decimals
  })
  return `${props.prefix}${formatter.format(displayValue.value)}${props.suffix}`
})

const runTo = (from: number, to: number) => {
  stopAnimation?.()
  stopAnimation = null
  if (typeof window === "undefined" || prefersReducedMotion() || props.duration <= 0) {
    displayValue.value = to
    return
  }
  const controls = animate(from, to, {
    duration: props.duration,
    ease: [0.22, 1, 0.36, 1],
    onUpdate: (latest) => {
      displayValue.value = latest
    }
  })
  stopAnimation = () => controls.stop()
}

onMounted(() => {
  runTo(0, props.value)
})

watch(
  () => props.value,
  (next) => {
    runTo(displayValue.value, next)
  }
)

onBeforeUnmount(() => {
  stopAnimation?.()
})
</script>

<template>
  <div class="inline-flex flex-col">
    <span
      v-if="props.label"
      class="text-fg-500 text-xs font-medium"
    >
      {{ props.label }}
    </span>
    <span class="text-fg text-2xl font-bold tracking-tight tabular-nums">
      {{ formatted }}
    </span>
  </div>
</template>
