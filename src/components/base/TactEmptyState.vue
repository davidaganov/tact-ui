<script setup lang="ts">
import type { Component } from "vue"
import TactIcon from "../ui/TactIcon.vue"

const props = defineProps<{
  icon?: Component
  title: string
  description?: string
}>()
</script>

<template>
  <div
    class="flex min-w-0 flex-col items-center justify-center px-(--ui-card-padding) py-16 text-center wrap-anywhere"
  >
    <div
      v-if="props.icon"
      class="bg-surface-300 text-fg-500 mb-4 flex size-12 items-center justify-center rounded-xl"
    >
      <tact-icon
        :icon="props.icon"
        :size="24"
        :stroke-width="1.6"
      />
    </div>

    <h3 class="text-h5 text-fg font-bold">{{ props.title }}</h3>

    <p
      v-if="props.description"
      class="text-body-md text-fg-500 mt-1.5 max-w-sm"
    >
      {{ props.description }}
    </p>

    <div
      v-if="$slots.action"
      class="mt-5"
    >
      <slot name="action" />
    </div>
  </div>
</template>
