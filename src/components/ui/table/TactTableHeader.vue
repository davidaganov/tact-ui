<script setup lang="ts">
import { cn } from "../../../lib/cn"

const props = defineProps<{
  class?: string | Record<string, boolean>
}>()
</script>

<template>
  <thead :class="cn('bg-surface-50', props.class)">
    <slot />
  </thead>
</template>
