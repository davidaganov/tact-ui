<script setup lang="ts">
import { computed } from "vue"
import { ColorFieldInput, ColorFieldRoot } from "reka-ui"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import TactColorSwatch from "./TactColorSwatch.vue"

const props = defineProps<{ label?: string; id?: string; disabled?: boolean }>()
const model = defineModel<string>({ default: "#000000" })
const { messages } = useUiKitConfig()
const { controlId, labelId, fieldAttrs } = useFormControl(model, { id: () => props.id })
// Reka UI cannot read an empty string as a color
const color = computed(() => model.value || "#000000")
const update = (value: string) => {
  model.value = value
}
</script>
<template>
  <color-field-root
    :model-value="color"
    :disabled="props.disabled"
    class="flex h-(--ui-control-h-md) items-center gap-2 rounded-(--ui-input-radius) border border-border-200 bg-surface p-(--ui-control-inset-md) focus-within:ring-2 focus-within:ring-primary has-aria-invalid:border-danger has-aria-invalid:bg-danger-light"
    @update:model-value="update"
  >
    <tact-color-swatch
      :color="color"
      :style="{
        height: '100%',
        borderRadius: 'max(0px, calc(var(--ui-input-radius) - var(--ui-control-inset-md)))'
      }"
    />
    <color-field-input
      v-bind="fieldAttrs"
      :id="controlId"
      :aria-label="props.label ?? (labelId ? undefined : messages.common.hexColor)"
      class="ios-field-text min-w-0 flex-1 bg-transparent pr-1 font-mono text-sm text-fg outline-none disabled:cursor-not-allowed"
    />
  </color-field-root>
</template>
