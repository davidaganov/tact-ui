<script setup lang="ts">
import { ColorSwatchPickerItem, ColorSwatchPickerItemSwatch, ColorSwatchPickerRoot } from "reka-ui"
import { useFormControl } from "../../composables/useFormControl"

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  label: string
  options: readonly { value: string; label: string; disabled?: boolean }[]
  disabled?: boolean
}>()
const model = defineModel<string>()
const { controlId, fieldAttrs } = useFormControl(model, { isRoot: true })
</script>
<template>
  <color-swatch-picker-root
    v-bind="{ ...$attrs, ...fieldAttrs }"
    :id="controlId"
    v-model="model"
    :aria-label="props.label"
    :disabled="props.disabled"
    class="flex flex-wrap gap-2"
  >
    <color-swatch-picker-item
      v-for="option in props.options"
      :key="option.value"
      :value="option.value"
      :disabled="option.disabled"
      :aria-label="option.label"
      class="flex h-(--ui-control-h-sm) aspect-square cursor-pointer items-center justify-center rounded-(--ui-input-radius) border border-border-200 p-(--ui-control-inset-sm) data-[state=checked]:border-primary data-[state=checked]:ring-2 data-[state=checked]:ring-primary focus-visible:ring-2 focus-visible:ring-primary data-disabled:cursor-not-allowed"
    >
      <color-swatch-picker-item-swatch
        class="size-full rounded-[max(0px,calc(var(--ui-input-radius)-var(--ui-control-inset-sm)))] border border-border-200 bg-(--reka-color-swatch-color)"
      />
    </color-swatch-picker-item>
  </color-swatch-picker-root>
</template>
