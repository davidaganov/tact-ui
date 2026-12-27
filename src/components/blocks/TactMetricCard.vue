<script setup lang="ts">
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"
import TactCard from "../ui/TactCard.vue"

const props = defineProps<{
  ui?: UiParts<"MetricCard">
  label: string
  value: string | number
  detail?: string
}>()

const part = useUiParts("MetricCard", props)
</script>
<template>
  <tact-card :class="part('root', 'min-w-0')">
    <div class="flex items-center justify-between gap-2">
      <span :class="part('label', 'min-w-0 text-body-sm text-fg-700 wrap-anywhere')">
        {{ props.label }}
      </span>
      <slot name="icon" />
    </div>
    <div :class="part('value', 'text-h2 mt-2 tabular-nums wrap-anywhere')">
      <slot name="value">{{ props.value }}</slot>
    </div>
    <div
      v-if="props.detail || $slots.default"
      :class="part('detail', 'text-body-sm mt-2 text-fg-700')"
    >
      <slot>{{ props.detail }}</slot>
    </div>
  </tact-card>
</template>
