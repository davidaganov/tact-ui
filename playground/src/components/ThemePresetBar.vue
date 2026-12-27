<script setup lang="ts">
import { computed } from "vue"
import { ChevronLeft, ChevronRight, MoreVertical, Shuffle } from "@lucide/vue"
import {
  TactButton,
  TactDropdown,
  type UiDropdownItem,
  type UiPreset,
  uiPresets
} from "../../../src"
import { usePlaygroundI18n } from "../i18n"
import type { CuratedTheme } from "../themeStudio/curatedThemes"
import StudioPresetPicker from "./themeStudio/StudioPresetPicker.vue"

const PRESET_KEYS = Object.keys(uiPresets) as UiPreset[]

const props = defineProps<{
  modelValue: UiPreset
  activeCuratedId?: string
  savedNames?: readonly string[]
}>()

const emit = defineEmits<{
  select: [preset: UiPreset]
  "select-curated": [theme: CuratedTheme]
  "load-saved": [name: string]
  "apply-site-theme": []
  "reset-site-theme": []
}>()

const { lang } = usePlaygroundI18n()

const moreToolItems = computed<UiDropdownItem[]>(() =>
  lang.value === "ru"
    ? [
        { value: "apply", label: "Применить к сайту" },
        { value: "reset-site", label: "Сбросить тему сайта" }
      ]
    : [
        { value: "apply", label: "Apply to site" },
        { value: "reset-site", label: "Reset site theme" }
      ]
)

const handleMoreToolSelect = (value: string) => {
  if (value === "apply") emit("apply-site-theme")
  else if (value === "reset-site") emit("reset-site-theme")
}

const cyclePreset = (delta: -1 | 1) => {
  const index = PRESET_KEYS.indexOf(props.modelValue)
  const next = PRESET_KEYS[(index + delta + PRESET_KEYS.length) % PRESET_KEYS.length]
  if (next) emit("select", next)
}

const shufflePreset = () => {
  const candidates = PRESET_KEYS.filter((key) => key !== props.modelValue)
  const next = candidates[Math.floor(Math.random() * candidates.length)]
  if (next) emit("select", next)
}
</script>

<template>
  <div class="border-border-200 bg-surface flex h-12 shrink-0 items-center gap-1.5 border-b px-2.5">
    <div class="min-w-0 flex-1">
      <studio-preset-picker
        :model-value="props.modelValue"
        :active-curated-id="props.activeCuratedId"
        :label="lang === 'ru' ? 'Тема превью' : 'Preview theme'"
        :saved-names="props.savedNames"
        @select="(preset) => emit('select', preset)"
        @select-curated="(entry) => emit('select-curated', entry)"
        @load-saved="(name) => emit('load-saved', name)"
      />
    </div>
    <div class="flex shrink-0 items-center gap-0.5">
      <tact-button
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="ChevronLeft"
        :aria-label="lang === 'ru' ? 'Предыдущая тема' : 'Previous theme'"
        :title="lang === 'ru' ? 'Предыдущая тема' : 'Previous theme'"
        @click="() => cyclePreset(-1)"
      />
      <tact-button
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="ChevronRight"
        :aria-label="lang === 'ru' ? 'Следующая тема' : 'Next theme'"
        :title="lang === 'ru' ? 'Следующая тема' : 'Next theme'"
        @click="() => cyclePreset(1)"
      />
      <tact-dropdown
        align="end"
        size="xs"
        trigger-as-child
        :items="moreToolItems"
        @select="handleMoreToolSelect"
      >
        <template #trigger>
          <tact-button
            size="xs"
            color="neutral"
            variant="ghost"
            :icon="MoreVertical"
            :aria-label="lang === 'ru' ? 'Ещё' : 'More'"
            :title="lang === 'ru' ? 'Ещё' : 'More'"
          />
        </template>
      </tact-dropdown>
      <tact-button
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="Shuffle"
        :aria-label="lang === 'ru' ? 'Случайная тема' : 'Random theme'"
        :title="lang === 'ru' ? 'Случайная тема' : 'Random theme'"
        @click="shufflePreset"
      />
    </div>
  </div>
</template>
