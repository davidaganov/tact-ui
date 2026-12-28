<script setup lang="ts">
import { computed } from "vue"
import { RotateCcw } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import TactButton from "../ui/TactButton.vue"
import TactIcon from "../ui/TactIcon.vue"

const props = withDefaults(
  defineProps<{
    accent?: string
    presets?: readonly string[]
    accentLabel?: string
    accentDescription?: string
    customLabel?: string
    resetLabel?: string
    showCustomAccent?: boolean
    showReset?: boolean
  }>(),
  {
    accent: "",
    presets: () => ["#7c3aed", "#4f62d6", "#0369a1", "#057561", "#17784c", "#c93915", "#a3583c"],
    accentLabel: undefined,
    accentDescription: undefined,
    customLabel: undefined,
    resetLabel: undefined,
    showCustomAccent: true,
    showReset: true
  }
)

const { messages } = useUiKitConfig()
const text = computed(() => messages.value.common)
const resolvedCustomLabel = computed(
  () => props.customLabel ?? text.value.customColor ?? "Pick custom color"
)

const emit = defineEmits<{
  "update:accent": [hex: string, event?: MouseEvent]
  resetAccent: [event?: MouseEvent]
}>()

const isAccentActive = (hex: string) =>
  Boolean(props.accent) && props.accent.toLowerCase() === hex.toLowerCase()

const isCustomAccent = computed(
  () => Boolean(props.accent) && !props.presets.some((hex) => isAccentActive(hex))
)

const handleSelectAccent = (hex: string, event: MouseEvent) => {
  emit("update:accent", hex, event)
}

const handleCustomInput = (event: Event) => {
  const value = (event.target as HTMLInputElement).value
  if (/^#[0-9a-fA-F]{6}$/.test(value)) {
    emit("update:accent", value.toLowerCase())
  }
}

const handleReset = (event: MouseEvent) => {
  emit("resetAccent", event)
}
</script>

<template>
  <div class="space-y-3">
    <slot name="before" />

    <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div class="space-y-0.5">
        <span class="text-fg block text-xs font-medium">
          {{ props.accentLabel ?? text.accentColor ?? "Accent color" }}
        </span>
        <span
          v-if="props.accentDescription"
          class="text-fg-500 block text-xs"
        >
          {{ props.accentDescription }}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <tact-button
          v-if="props.showReset && isCustomAccent"
          color="neutral"
          variant="ghost"
          icon
          size="xs"
          type="button"
          :title="props.resetLabel ?? text.reset"
          :aria-label="props.resetLabel ?? text.reset"
          @click="handleReset"
        >
          <tact-icon
            :icon="RotateCcw"
            :size="14"
          />
        </tact-button>

        <button
          v-for="hex in props.presets"
          :key="hex"
          type="button"
          class="size-(--ui-control-h-xs) cursor-pointer rounded-(--ui-button-radius) border transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          :class="isAccentActive(hex) ? 'border-surface ring-fg/60 ring-2' : 'border-border-200'"
          :style="{ backgroundColor: hex }"
          :title="hex"
          :aria-label="hex"
          :aria-pressed="isAccentActive(hex)"
          @click="(event) => handleSelectAccent(hex, event)"
        />

        <label
          v-if="props.showCustomAccent"
          class="border-border-400 hover:border-primary relative size-(--ui-control-h-xs) cursor-pointer overflow-hidden rounded-(--ui-button-radius) border border-dashed transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary"
          :title="resolvedCustomLabel"
        >
          <span
            v-if="isCustomAccent && props.accent"
            class="absolute inset-0"
            :style="{ backgroundColor: props.accent }"
          />
          <input
            type="color"
            class="absolute inset-0 size-full cursor-pointer opacity-0"
            :aria-label="resolvedCustomLabel"
            :value="props.accent || props.presets[0] || '#7c3aed'"
            @input="handleCustomInput"
          />
        </label>
      </div>
    </div>

    <slot name="after" />
  </div>
</template>
