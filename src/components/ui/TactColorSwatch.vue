<script setup lang="ts">
import { ColorSwatch } from "reka-ui"

const props = defineProps<{ color: string; label?: string }>()
</script>
<template>
  <color-swatch
    :color="props.color"
    :role="props.label ? 'img' : undefined"
    :aria-label="props.label"
    :aria-hidden="!props.label"
    class="inline-block h-(--ui-control-h-xs) aspect-square shrink-0 rounded-(--ui-input-radius) border border-border-200 bg-(--reka-color-swatch-color)"
  />
</template>
