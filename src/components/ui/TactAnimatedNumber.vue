<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"

const props = withDefaults(
  defineProps<{
    value: number
    duration?: number
    locale?: string
    format?: Intl.NumberFormatOptions
  }>(),
  { duration: 560, locale: undefined, format: undefined }
)
const { locale: kitLocale, theme } = useUiKitConfig()
const current = ref(props.value)
const formatter = computed(
  () => new Intl.NumberFormat(props.locale ?? kitLocale.value.code, props.format)
)
// Frames keep the precision of the values, so that whole numbers do not flash fractions
const countDecimals = (value: number) => (String(value).split(".")[1] ?? "").length

let frame = 0
const run = (from: number) => {
  if (frame) cancelAnimationFrame(frame)
  if (
    props.duration <= 0 ||
    theme.value.motion?.preset === "instant" ||
    !window.requestAnimationFrame ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) {
    current.value = props.value
    return
  }
  const start = performance.now()
  const duration = props.duration / Math.max(0.25, theme.value.motion?.speed ?? 1)
  const decimals = Math.min(20, Math.max(countDecimals(from), countDecimals(props.value)))
  const tick = (time: number) => {
    const progress = Math.min(1, Math.max(0, (time - start) / duration))
    const value = from + (props.value - from) * (1 - (1 - progress) ** 3)
    current.value = progress < 1 ? Number(value.toFixed(decimals)) : props.value
    if (progress < 1) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}
watch(
  () => props.value,
  () => run(current.value)
)
onMounted(() => run(0))
onBeforeUnmount(() => {
  if (frame) cancelAnimationFrame(frame)
})
</script>
<template>
  <span class="tabular-nums">
    <span class="sr-only">{{ formatter.format(props.value) }}</span>
    <span aria-hidden="true">{{ formatter.format(current) }}</span>
  </span>
</template>
