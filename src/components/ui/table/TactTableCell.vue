<script setup lang="ts">
import { cn } from "../../../lib/cn"

const props = defineProps<{
  class?: string
  colspan?: number
}>()
</script>

<template>
  <td
    :class="cn('text-body-md p-(--ui-cell-padding) wrap-anywhere', props.class)"
    :colspan="props.colspan"
  >
    <slot />
  </td>
</template>
