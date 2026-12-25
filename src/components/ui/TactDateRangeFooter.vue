<script setup lang="ts">
import { cn } from "../../lib/cn"
import type { DateRangePreset } from "../../types"
import TactButton from "./TactButton.vue"

const props = defineProps<{
  presets: readonly DateRangePreset[]
  autoApply: boolean
  canApply: boolean
  draftRangeLabel: string
  applyLabel: string
  isPresetSelected: (days: number) => boolean
  testId?: string
}>()

const emit = defineEmits<{
  (e: "select-preset", days: number): void
  (e: "apply"): void
}>()

const handleSelectPreset = (days: number) => {
  emit("select-preset", days)
}

const handleApply = () => {
  emit("apply")
}
</script>

<template>
  <div
    v-if="props.presets.length || !props.autoApply"
    class="border-border-100 flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5"
  >
    <div
      v-if="props.presets.length"
      class="flex flex-wrap items-center gap-1.5"
    >
      <button
        v-for="preset in props.presets"
        :key="preset.key"
        type="button"
        :aria-pressed="props.isPresetSelected(preset.days)"
        :class="
          cn(
            'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-all',
            props.isPresetSelected(preset.days)
              ? 'border-primary bg-primary-50 text-primary-500 ring-primary/30 ring-1'
              : 'border-border-200 bg-surface text-fg-700 hover:border-fg-400 hover:bg-surface-50'
          )
        "
        @click="handleSelectPreset(preset.days)"
      >
        {{ preset.label }}
      </button>
    </div>

    <div class="ml-auto flex items-center gap-2.5">
      <span
        v-if="props.draftRangeLabel"
        class="text-fg-500 hidden text-xs font-medium tabular-nums sm:inline"
      >
        {{ props.draftRangeLabel }}
      </span>

      <tact-button
        v-if="!props.autoApply"
        type="button"
        variant="solid"
        size="xs"
        class="rounded-full px-3.5 font-medium"
        :disabled="!props.canApply"
        :data-testid="props.testId ? props.testId + '-apply' : undefined"
        @click="handleApply"
      >
        {{ props.applyLabel }}
      </tact-button>
    </div>
  </div>
</template>
