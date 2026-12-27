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
            'min-h-(--ui-control-h-xs) cursor-pointer rounded-(--ui-button-radius) border px-(--ui-control-px-sm) text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none',
            props.isPresetSelected(preset.days)
              ? 'border-primary bg-primary-50 text-fg hover:bg-primary-100'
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
        class="font-medium"
        :disabled="!props.canApply"
        :data-testid="props.testId ? props.testId + '-apply' : undefined"
        @click="handleApply"
      >
        {{ props.applyLabel }}
      </tact-button>
    </div>
  </div>
</template>
