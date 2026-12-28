<script setup lang="ts">
import { computed, type HTMLAttributes } from "vue"
import { ColorAreaArea, ColorAreaRoot, ColorAreaThumb, convertToHsb, normalizeColor } from "reka-ui"
import { useFormControl } from "../../composables/useFormControl"
import { cn } from "../../lib/cn"

type ColorChannel =
  "hue" | "saturation" | "brightness" | "lightness" | "red" | "green" | "blue" | "alpha"

const props = withDefaults(
  defineProps<{
    label?: string
    colorSpace?: "hsb" | "hsl" | "rgb"
    xChannel?: ColorChannel
    yChannel?: ColorChannel
    disabled?: boolean
    class?: HTMLAttributes["class"]
  }>(),
  {
    label: undefined,
    colorSpace: "hsb",
    xChannel: "saturation",
    yChannel: "brightness",
    disabled: false,
    class: undefined
  }
)

const model = defineModel<string>({ default: "#7251b5" })
const { fieldAttrs, buttonAttrs } = useFormControl(model, { isNamed: () => Boolean(props.label) })

const normalizedHex = computed(() => model.value || "#7251b5")
// The saturation of HSB is another number than the one of HSL, which Reka UI takes for a HEX color
const color = computed(() => {
  const rgb = normalizeColor(normalizedHex.value)
  return props.colorSpace === "hsb" ? convertToHsb(rgb) : rgb
})
// Without a label Reka UI names the channels
const labelAttrs = computed(() => (props.label ? { "aria-label": props.label } : {}))

const handleUpdateColor = (value: unknown) => {
  if (typeof value === "string" && value.length > 0) {
    model.value = value
  }
}
</script>

<template>
  <color-area-root
    v-slot="{ style }"
    class="block w-full min-w-48"
    :color-space="props.colorSpace"
    :x-channel="props.xChannel"
    :y-channel="props.yChannel"
    :model-value="color"
    :disabled="props.disabled"
    @update:model-value="handleUpdateColor"
  >
    <color-area-area
      :class="
        cn(
          'border-border-200 relative h-36 w-full cursor-crosshair overflow-hidden rounded-(--ui-radius-md) border data-disabled:cursor-not-allowed data-disabled:opacity-50',
          props.class
        )
      "
      :style="style"
    >
      <color-area-thumb
        v-bind="{ ...labelAttrs, ...buttonAttrs, ...fieldAttrs }"
        class="block size-4 cursor-grab rounded-xs border-2 border-surface ring-1 ring-fg active:cursor-grabbing data-disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none"
        :style="{ backgroundColor: normalizedHex }"
      />
    </color-area-area>
  </color-area-root>
</template>
