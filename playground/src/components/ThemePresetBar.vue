<script setup lang="ts">
import { ref } from "vue"
import { ChevronLeft, ChevronRight, MoreVertical, RotateCcw, Shuffle } from "@lucide/vue"
import {
  TactButton,
  TactIcon,
  TactPopover,
  TactSwitch,
  type UiPreset,
  uiPresets
} from "../../../src"
import { usePlaygroundI18n } from "../i18n"
import type { CuratedTheme } from "../themeStudio/curatedThemes"
import StudioPresetPicker from "./themeStudio/StudioPresetPicker.vue"

const PRESET_KEYS = Object.keys(uiPresets) as UiPreset[]

const props = withDefaults(
  defineProps<{
    modelValue: UiPreset
    activeCuratedId?: string
    savedNames?: readonly string[]
    liveSiteTheme?: boolean
    inline?: boolean
  }>(),
  {
    activeCuratedId: "",
    savedNames: () => [],
    liveSiteTheme: true,
    inline: false
  }
)

const emit = defineEmits<{
  select: [preset: UiPreset]
  "select-curated": [theme: CuratedTheme]
  "load-saved": [name: string]
  "update:live-site-theme": [value: boolean]
  "apply-site-theme": []
  "reset-site-theme": []
}>()

const { lang } = usePlaygroundI18n()
const menuOpen = ref(false)

const handleToggleLive = (value: boolean) => {
  emit("update:live-site-theme", value)
}

const handleApplyNow = () => {
  menuOpen.value = false
  emit("apply-site-theme")
}

const handleResetSite = () => {
  menuOpen.value = false
  emit("reset-site-theme")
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
  <div
    :class="
      props.inline
        ? 'flex shrink-0 items-center gap-1'
        : 'border-border-200 bg-surface flex min-h-13 shrink-0 items-center gap-1.5 border-b px-2.5 py-2'
    "
  >
    <div :class="props.inline ? 'w-44 min-w-0 sm:w-52' : 'min-w-0 flex-1'">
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
      <tact-popover
        v-model:open="menuOpen"
        align="end"
        width="w-60"
        content-class="p-2"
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

        <div class="space-y-1">
          <div class="flex items-center justify-between gap-3 rounded-md px-2 py-1.5">
            <div class="min-w-0">
              <p class="text-fg-900 text-xs font-medium">
                {{ lang === "ru" ? "Применять к сайту" : "Sync with site" }}
              </p>
              <p class="text-fg-500 text-[11px]">
                {{ lang === "ru" ? "Менять тему сразу везде" : "Apply changes to the whole site" }}
              </p>
            </div>
            <tact-switch
              :model-value="props.liveSiteTheme"
              :aria-label="lang === 'ru' ? 'Применять к сайту' : 'Sync with site'"
              @update:model-value="handleToggleLive"
            />
          </div>

          <button
            v-if="!props.liveSiteTheme"
            type="button"
            class="text-fg-700 hover:bg-surface-100 hover:text-fg-900 flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors"
            @click="handleApplyNow"
          >
            {{ lang === "ru" ? "Применить к сайту" : "Apply to site" }}
          </button>

          <div class="border-border-200 my-1 border-t" />

          <button
            type="button"
            class="text-fg-700 hover:bg-surface-100 hover:text-fg-900 flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors"
            @click="handleResetSite"
          >
            <tact-icon
              :icon="RotateCcw"
              :size="14"
              class="text-fg-500 shrink-0"
            />
            <span>{{ lang === "ru" ? "Сбросить тему сайта" : "Reset site theme" }}</span>
          </button>
        </div>
      </tact-popover>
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
