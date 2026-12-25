<script setup lang="ts">
import { cn } from "../../../lib/cn"

const props = defineProps<{
  class?: string
}>()
</script>

<template>
  <tr
    :class="
      cn(
        'border-border-200 duration-fast hover:bg-surface-50 border-b transition-colors',
        props.class
      )
    "
  >
    <slot />
  </tr>
</template>
