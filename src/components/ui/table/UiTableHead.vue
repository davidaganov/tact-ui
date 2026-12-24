<script setup lang="ts">
import { cn } from "../../../lib/cn"

const props = defineProps<{
  class?: string
}>()
</script>

<template>
  <th
    :class="
      cn(
        'border-border-200 text-label-sm text-fg-500 border-b px-4 py-2.5 text-left font-semibold tracking-wider uppercase',
        props.class
      )
    "
  >
    <slot />
  </th>
</template>
