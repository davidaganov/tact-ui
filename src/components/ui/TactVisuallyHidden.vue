<script setup lang="ts">
import { VisuallyHidden } from "reka-ui"

const props = withDefaults(
  defineProps<{
    as?: string
    asChild?: boolean
    feature?: "focusable" | "fully-hidden"
  }>(),
  {
    as: "span",
    asChild: false,
    feature: "focusable"
  }
)
</script>

<template>
  <visually-hidden
    :as="props.as"
    :as-child="props.asChild"
    :feature="props.feature"
  >
    <slot />
  </visually-hidden>
</template>
