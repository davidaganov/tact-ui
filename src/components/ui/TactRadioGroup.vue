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
const { controlId, fieldAttrs, groupAttrs } = useFormControl(model, {
  isRoot: true,
  isNamed: () => Boolean(props.label)
})
</script>
<template>
  <radio-group-root
    v-bind="{
      ...$attrs,
      ...groupAttrs,
      ...fieldAttrs,
      ...(props.label && { 'aria-label': props.label })
    }"
    :id="controlId"
    v-model="model"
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
