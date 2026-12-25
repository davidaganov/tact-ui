<script setup lang="ts">
import { RadioGroupRoot } from "reka-ui"

const props = defineProps<{
  label?: string
  disabled?: boolean
  orientation?: "horizontal" | "vertical"
}>()
const model = defineModel<string | null>({ default: null })
</script>
<template>
  <radio-group-root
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
