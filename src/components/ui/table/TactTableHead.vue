<script setup lang="ts">
import { cn } from "../../../lib/cn"

const props = defineProps<{
  class?: string
}>()
</script>

<template>
  <th
    scope="col"
    :class="
      cn(
        'border-border-200 text-label-sm text-fg-500 border-b px-4 py-[var(--ui-cell-padding,10px)] text-start font-semibold tracking-wider uppercase',
        props.class
      )
    "
  >
    <slot />
  </th>
</template>
