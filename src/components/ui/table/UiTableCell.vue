<script setup lang="ts">
import { cn } from "../../../lib/cn"

const props = defineProps<{
  class?: string
  colspan?: number
}>()
</script>

<template>
  <td
    :class="cn('text-body-md px-4 py-3', props.class)"
    :colspan="props.colspan"
  >
    <slot />
  </td>
</template>
