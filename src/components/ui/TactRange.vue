<script setup lang="ts">
import { computed, type HTMLAttributes, ref } from "vue"
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from "reka-ui"
import { useFormControl } from "../../composables/useFormControl"
import { useLiquidGlass } from "../../composables/useLiquidGlass"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Range">
    min: number
    max: number
    mode: "single" | "range"
    label: string
    step?: number
    disabled?: boolean
    class?: HTMLAttributes["class"]
    trackClass?: HTMLAttributes["class"]
    rangeClass?: HTMLAttributes["class"]
    thumbClass?: HTMLAttributes["class"]
    minLabel?: string
    maxLabel?: string
    testId?: string
  }>(),
  {
    ui: undefined,
    step: 1,
    disabled: false,
    class: undefined,
    trackClass: undefined,
    rangeClass: undefined,
    thumbClass: undefined,
    minLabel: undefined,
    maxLabel: undefined,
    testId: undefined
  }
)
const part = useUiParts("Range", props)

const emit = defineEmits<{
  valueCommit: [value: number | [number, number]]
}>()

const model = defineModel<number | [number, number]>({ required: true })
const { fieldAttrs } = useFormControl(model)

const sliderValue = computed<number[]>({
  get: () => {
    const values = Array.isArray(model.value) ? model.value : [model.value]
    const lowerValue = Math.min(props.max, Math.max(props.min, values[0] ?? props.min))

    if (props.mode === "single") return [lowerValue]

    const upperValue = Math.min(props.max, Math.max(props.min, values[1] ?? props.max))
    return [Math.min(lowerValue, upperValue), Math.max(lowerValue, upperValue)]
  },
  set: (values) => {
    if (dragProgress.value !== undefined && props.mode === "single") {
      model.value = snappedFromProgress(Number(dragProgress.value))
      return
    }
    const lowerValue = values[0] ?? props.min

    if (props.mode === "single") {
      model.value = lowerValue
      return
    }

    const upperValue = values[1] ?? props.max
    model.value = [Math.min(lowerValue, upperValue), Math.max(lowerValue, upperValue)]
  }
})

const { messages } = useUiKitConfig()

const thumbLabels = computed(() => {
  if (props.mode === "single") return [props.label]
  const { min, max } = messages.value.common
  return [props.minLabel ?? `${props.label} ${min}`, props.maxLabel ?? `${props.label} ${max}`]
})

const pointerFocus = ref(false)
const dragging = ref(false)
// Keep Reka's model and ARIA values stepped, but follow the pointer between ticks.
const dragProgress = ref<string>()
let dragAxis: { left: number; width: number; rtl: boolean; id: number } | undefined
const startDrag = (event: PointerEvent) => {
  if (props.disabled) return
  pointerFocus.value = true
  dragging.value = true
  if (!isLiquidGlass.value || props.mode !== "single" || props.max <= props.min) return
  const root = event.currentTarget as HTMLElement
  const { left, width } = root.getBoundingClientRect()
  const thumbW = thumb.value?.offsetWidth ?? 0
  dragAxis = {
    left: left + thumbW / 2,
    width: Math.max(1, width - thumbW),
    rtl: getComputedStyle(root).direction === "rtl",
    id: event.pointerId
  }
}
const snappedFromProgress = (progress: number) => {
  const raw = props.min + progress * (props.max - props.min)
  const step = props.step > 0 ? props.step : 1
  const stepped = Math.round((raw - props.min) / step) * step + props.min
  return Math.min(props.max, Math.max(props.min, stepped))
}
const moveDrag = (event: PointerEvent) => {
  if (!dragAxis?.width || dragAxis.id !== event.pointerId || props.disabled) return
  const x = Math.min(1, Math.max(0, (event.clientX - dragAxis.left) / dragAxis.width))
  const progress = dragAxis.rtl ? 1 - x : x
  dragProgress.value = String(progress)
  model.value = snappedFromProgress(progress)
}
const endDrag = () => {
  dragProgress.value = undefined
  dragAxis = undefined
  dragging.value = false
}
const thumbRefs = ref<(HTMLElement | null)[]>([])
// Both thumbs share geometry. Keep the map mounted while the lens settles.
const thumb = computed(() => thumbRefs.value[0] ?? null)
const { glassStyle, isLiquidGlass } = useLiquidGlass(thumb, {
  mode: "range"
})

const rootStyle = computed<Record<string, string> | undefined>(() => {
  if (!isLiquidGlass.value) return undefined
  const span = Math.max(1e-9, props.max - props.min)
  const clamp = (value: number) => String(Math.min(1, Math.max(0, (value - props.min) / span)))
  const endValue = sliderValue.value[sliderValue.value.length - 1] ?? props.min
  const style: Record<string, string> = {
    "--glass-fill-end": dragProgress.value ?? clamp(endValue)
  }
  if (props.mode === "range") {
    style["--glass-fill-start"] = clamp(sliderValue.value[0] ?? props.min)
  }
  if (dragProgress.value) {
    style["--range-progress"] = dragProgress.value
  }
  return style
})

const setThumbRef = (el: unknown, index: number) => {
  thumbRefs.value[index] = el instanceof HTMLElement ? el : null
}

const handleValueCommit = (values: number[]) => {
  const lowerValue = values[0]
  if (lowerValue === undefined) return

  if (props.mode === "single") {
    emit("valueCommit", lowerValue)
    return
  }

  const upperValue = values[1]
  if (upperValue !== undefined) emit("valueCommit", [lowerValue, upperValue])
}
</script>

<template>
  <slider-root
    v-model="sliderValue"
    data-ui-range
    class="ui-range relative flex h-(--ui-control-h-sm) w-full touch-none items-center select-none data-disabled:cursor-not-allowed data-disabled:opacity-50"
    :class="part('root', isLiquidGlass && 'ui-glass-range', props.class)"
    :min="props.min"
    :max="props.max"
    :step="props.step"
    thumb-alignment="contain"
    :style="rootStyle"
    :data-range-mode="props.mode"
    :data-following="dragProgress ? '' : undefined"
    :disabled="props.disabled"
    :data-testid="props.testId"
    :data-pointer-focus="(isLiquidGlass && pointerFocus) || undefined"
    :data-dragging="(isLiquidGlass && dragging) || undefined"
    @pointerdown.capture="startDrag"
    @pointermove.capture="moveDrag"
    @pointerup="endDrag"
    @pointercancel="endDrag"
    @lostpointercapture="endDrag"
    @keydown="pointerFocus = false"
    @focusout="pointerFocus = false"
    @value-commit="handleValueCommit"
  >
    <slider-track
      data-ui-range-track
      :class="
        part(
          'track',
          'bg-primary/20 relative h-1.5 grow cursor-pointer rounded-(--ui-radius-xs) data-disabled:cursor-not-allowed',
          isLiquidGlass && 'h-2 rounded-full',
          props.trackClass
        )
      "
    >
      <slider-range
        data-ui-range-fill
        :class="
          part(
            'range',
            'bg-primary absolute h-full rounded-(--ui-radius-xs) transition-[left,right] duration-75 ease-out',
            isLiquidGlass && 'rounded-full',
            props.rangeClass
          )
        "
      />
    </slider-track>
    <slider-thumb
      v-for="(thumbLabel, index) in thumbLabels"
      :key="thumbLabel"
      as-child
    >
      <span
        v-bind="fieldAttrs"
        :aria-label="thumbLabel"
        :aria-valuenow="sliderValue[index]"
        :class="
          part(
            'thumb',
            'block cursor-grab transition-[transform,background-color,box-shadow] duration-fast ease-out active:cursor-grabbing data-disabled:cursor-not-allowed focus-visible:outline-none',
            isLiquidGlass
              ? 'ui-glass-handle rounded-full'
              : 'border-primary bg-surface size-5 rounded-(--ui-radius-xs) border-2 focus-visible:ring-primary focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
            props.thumbClass
          )
        "
      >
        <span
          :ref="(el) => setThumbRef(el, index)"
          aria-hidden="true"
          :class="
            isLiquidGlass ? 'ui-glass-thumb pointer-events-none absolute rounded-full' : 'hidden'
          "
          :style="glassStyle"
        />
      </span>
    </slider-thumb>
  </slider-root>
</template>

<style scoped>
.ui-range:not(.ui-glass-range) :deep(> span[style*="left"]) {
  transition: left 75ms ease-out;
}
/* The thumb and fill must interpolate together, including in RTL. */
.ui-glass-range :deep(.ui-glass-handle),
.ui-glass-range :deep([data-ui-range-fill]) {
  transition:
    left var(--ui-dur-fast) cubic-bezier(0.22, 1, 0.36, 1),
    right var(--ui-dur-fast) cubic-bezier(0.22, 1, 0.36, 1);
}
.ui-glass-range :deep([data-ui-range-fill]) {
  inset-inline-end: calc(
    var(--glass-thumb-w) * 0.29 + (100% - var(--glass-thumb-w) * 0.58) * (1 - var(--glass-fill-end))
  ) !important;
}
.ui-glass-range[data-range-mode="range"] :deep([data-ui-range-fill]) {
  inset-inline-start: calc(
    var(--glass-thumb-w) * 0.29 + (100% - var(--glass-thumb-w) * 0.58) * var(--glass-fill-start)
  ) !important;
}
.ui-glass-range[data-following] :deep(.ui-glass-handle) {
  inset-inline-start: calc(
    var(--glass-thumb-w) / 2 + (100% - var(--glass-thumb-w)) * var(--range-progress)
  ) !important;
  transition: none;
}
.ui-glass-range[data-following] :deep([data-ui-range-fill]) {
  transition: none;
}
@media (prefers-reduced-motion: reduce) {
  .ui-glass-range :deep(.ui-glass-handle),
  .ui-glass-range :deep([data-ui-range-fill]),
  .ui-range :deep(> span[style*="left"]) {
    transition: none;
  }
}
</style>
