<script setup lang="ts">
import { computed, type HTMLAttributes } from "vue"
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from "reka-ui"
import { useFormControl } from "../../composables/useFormControl"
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
    class="relative flex h-(--ui-control-h-sm) w-full touch-none items-center select-none data-disabled:cursor-not-allowed data-disabled:opacity-50"
    :class="part('root', props.class)"
    :min="props.min"
    :max="props.max"
    :step="props.step"
    :disabled="props.disabled"
    :data-testid="props.testId"
    @value-commit="handleValueCommit"
  >
    <slider-track
      class="bg-primary/20 relative h-1.5 grow cursor-pointer rounded-(--ui-radius-xs) data-disabled:cursor-not-allowed"
      :class="part('track', props.trackClass)"
    >
      <slider-range
        class="bg-primary absolute h-full rounded-(--ui-radius-xs)"
        :class="part('range', props.rangeClass)"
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
            'border-primary bg-surface focus-visible:ring-primary block size-5 cursor-grab rounded-(--ui-radius-xs) border-2 active:cursor-grabbing data-disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none',
            props.thumbClass
          )
        "
      />
    </slider-thumb>
  </slider-root>
</template>
