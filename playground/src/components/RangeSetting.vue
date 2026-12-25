<script setup lang="ts">
import { TactRange } from "../../../src"

const props = defineProps<{
  label: string
  min: number
  max: number
  step: number
  suffix?: string
}>()

const modelValue = defineModel<number>({ required: true })
</script>

<template>
  <div class="space-y-1.5">
    <div class="flex items-center justify-between gap-2 text-xs">
      <span class="text-fg-700 font-medium">{{ props.label }}</span>
      <span class="text-fg-500 font-mono tabular-nums">
        {{ modelValue }}{{ props.suffix ?? "" }}
      </span>
    </div>
    <tact-range
      v-model="modelValue"
      mode="single"
      :label="props.label"
      :min="props.min"
      :max="props.max"
      :step="props.step"
    />
  </div>
</template>
