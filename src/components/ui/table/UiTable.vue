<script setup lang="ts">
import { cn } from "../../../lib/cn"

const props = defineProps<{
  class?: string
}>()
</script>

<template>
  <div class="relative w-full overflow-auto">
    <table
      :class="
        cn('font-body text-body-md w-full min-w-200 border-collapse caption-bottom', props.class)
      "
    >
      <slot />
    </table>
  </div>
</template>
