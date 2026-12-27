<script setup lang="ts">
import { cn } from "../../../lib/cn"

const props = defineProps<{
  class?: string
}>()
</script>

<template>
  <div class="relative min-w-0 w-full max-w-full overflow-auto">
    <table :class="cn('font-body text-body-md w-full border-collapse caption-bottom', props.class)">
      <slot />
    </table>
  </div>
</template>
