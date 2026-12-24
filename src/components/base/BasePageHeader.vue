<script setup lang="ts">
const props = defineProps<{
  title: string
  subtitle?: string
}>()
</script>

<template>
  <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div class="max-w-3xl">
      <div
        v-if="$slots.leading"
        class="mb-2"
      >
        <slot name="leading" />
      </div>

      <h1 class="font-display text-h2 text-fg font-bold tracking-tight">
        {{ props.title }}
      </h1>
      <p
        v-if="props.subtitle"
        class="text-body-md text-fg-500 mt-1"
      >
        {{ props.subtitle }}
      </p>
    </div>

    <div
      v-if="$slots.actions"
      class="flex shrink-0 items-center gap-2"
    >
      <slot name="actions" />
    </div>
  </div>
</template>
