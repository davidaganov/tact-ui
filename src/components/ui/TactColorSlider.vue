<script setup lang="ts">
import { computed, type HTMLAttributes } from "vue"
import { ColorSliderRoot, ColorSliderThumb, ColorSliderTrack } from "reka-ui"
import { useFormControl } from "../../composables/useFormControl"
import { cn } from "../../lib/cn"

type ColorChannel =
  "hue" | "saturation" | "brightness" | "lightness" | "red" | "green" | "blue" | "alpha"

const props = withDefaults(
  defineProps<{
    label?: string
    colorSpace?: "hsb" | "hsl" | "rgb"
    channel?: ColorChannel
    orientation?: "horizontal" | "vertical"
    disabled?: boolean
    class?: HTMLAttributes["class"]
  }>(),
  {
    label: undefined,
    colorSpace: "hsb",
    channel: "hue",
    orientation: "horizontal",
    disabled: false,
    class: undefined
  }
)

const model = defineModel<string>({ default: "#7251b5" })
const { fieldAttrs, buttonAttrs } = useFormControl(model, { isNamed: () => Boolean(props.label) })

const normalizedHex = computed(() => model.value || "#7251b5")
// Without a label Reka UI names the channel
const labelAttrs = computed(() => (props.label ? { "aria-label": props.label } : {}))

const handleUpdateColor = (value: unknown) => {
  if (typeof value === "string" && value.length > 0) {
    model.value = value
  }
}
</script>

<template>
  <color-slider-root
    :color-space="props.colorSpace"
    :channel="props.channel"
    :orientation="props.orientation"
    :model-value="normalizedHex"
    :disabled="props.disabled"
    :class="
      cn(
        'relative flex touch-none items-center select-none data-disabled:cursor-not-allowed data-disabled:opacity-50',
        props.orientation === 'vertical' ? 'h-36 w-4 flex-col justify-center' : 'h-4 w-full',
        props.class
      )
    "
    @update:model-value="handleUpdateColor"
  >
    <color-slider-track
      :class="
        cn(
          'border-border-200 relative cursor-pointer rounded-xs border data-disabled:cursor-not-allowed',
          props.orientation === 'vertical' ? 'h-full w-2.5' : 'h-2.5 w-full'
        )
      "
    />
    <color-slider-thumb
      v-bind="{ ...labelAttrs, ...buttonAttrs, ...fieldAttrs }"
      class="block size-4 cursor-grab rounded-xs border-2 border-surface ring-1 ring-fg active:cursor-grabbing data-disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none"
    />
  </color-slider-root>
</template>
