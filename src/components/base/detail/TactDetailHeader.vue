<script setup lang="ts">
const props = defineProps<{
  title: string
  subtitle?: string
}>()
</script>

<template>
  <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
    <div class="flex min-w-0 items-start gap-3">
      <div
        v-if="$slots.leading"
        class="mt-0.5 shrink-0"
      >
        <slot name="leading" />
      </div>

      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h1 class="font-display text-h2 text-fg font-bold tracking-tight wrap-anywhere">
            {{ props.title }}
          </h1>
          <slot name="badges" />
        </div>

        <p
          v-if="props.subtitle"
          class="text-body-sm text-fg-500 wrap-anywhere"
        >
          {{ props.subtitle }}
        </p>
        <slot name="meta" />
      </div>
    </div>

    <div
      v-if="$slots.actions"
      class="flex flex-wrap items-center gap-2 sm:justify-end"
    >
      <slot name="actions" />
    </div>
  </div>
</template>
