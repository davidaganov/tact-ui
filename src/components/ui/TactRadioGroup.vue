<script setup lang="ts">
import { RadioGroupRoot } from "reka-ui"
import { useFormControl } from "../../composables/useFormControl"

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  label?: string
  disabled?: boolean
  orientation?: "horizontal" | "vertical"
}>()
const model = defineModel<string | null>({ default: null })
const { controlId, fieldAttrs } = useFormControl(model, { isRoot: true })
</script>
<template>
  <radio-group-root
    v-bind="{ ...$attrs, ...fieldAttrs }"
    :id="controlId"
    v-model="model"
    :aria-label="props.label"
    :disabled="props.disabled"
    :orientation="props.orientation"
    :class="
      props.orientation === 'horizontal'
        ? 'flex flex-wrap items-center gap-4'
        : 'flex flex-col gap-2.5'
    "
  >
    <slot />
  </radio-group-root>
</template>
