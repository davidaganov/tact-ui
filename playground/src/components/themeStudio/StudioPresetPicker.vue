<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue"
import { Check, ChevronDown } from "@lucide/vue"
import {
  resolveUiTheme,
  semanticColors,
  TactIcon,
  TactPopover,
  TactScrollBlock,
  TactSearchField,
  type UiPreset,
  uiPresets,
  uiThemeTokens
} from "../../../../src"
import { usePlaygroundI18n } from "../../i18n"
import {
  BUILTIN_PRESET_GROUPS,
  CURATED_THEMES,
  type CuratedTheme,
  resolveCuratedTheme
} from "../../themeStudio/curatedThemes"

const props = defineProps<{
  modelValue: UiPreset
  activeCuratedId?: string
  label: string
  savedNames?: readonly string[]
}>()

const emit = defineEmits<{
  select: [preset: UiPreset]
  selectCurated: [theme: CuratedTheme]
  loadSaved: [name: string]
}>()

const { t } = usePlaygroundI18n()
const open = ref(false)
const query = ref("")
const results = useTemplateRef<HTMLElement>("results")

const focusFirstResult = (event: KeyboardEvent) => {
  const first = results.value?.querySelector<HTMLButtonElement>("button")
  if (!first) return
  event.preventDefault()
  first.focus()
}

const presetEntries = (Object.keys(uiPresets) as UiPreset[]).map((key) => {
  const resolved = resolveUiTheme({ preset: key })
  const tokens = uiThemeTokens(resolved)
  return {
    key,
    label: key.charAt(0).toUpperCase() + key.slice(1),
    group: BUILTIN_PRESET_GROUPS.satire.includes(key) ? ("satire" as const) : ("ours" as const),
    swatches: [
      resolved.accent,
      resolved.colors.secondary ?? semanticColors.secondary,
      tokens["--ui-surface"] ?? "#ffffff",
      tokens["--ui-border-100"] ?? "#d4d4d8"
    ]
  }
})

const curatedEntries = CURATED_THEMES.map((entry) => {
  const resolved = resolveCuratedTheme(entry)
  const tokens = uiThemeTokens(resolved)
  return {
    entry,
    id: entry.id,
    label: entry.label,
    group: entry.group,
    swatches: [
      resolved.accent,
      resolved.colors.secondary ?? semanticColors.secondary,
      tokens["--ui-surface"] ?? "#ffffff",
      tokens["--ui-border-100"] ?? "#d4d4d8"
    ]
  }
})

const activeEntry = computed(() => {
  if (props.activeCuratedId) {
    const match = curatedEntries.find((item) => item.id === props.activeCuratedId)
    if (match) return match
  }
  return presetEntries.find((entry) => entry.key === props.modelValue) ?? presetEntries[0]!
})

const filteredOurs = computed(() => {
  const q = query.value.trim().toLowerCase()
  return presetEntries.filter((entry) => entry.group === "ours" && (!q || entry.key.includes(q)))
})

const filteredServices = computed(() => {
  const q = query.value.trim().toLowerCase()
  return curatedEntries.filter(
    (entry) =>
      entry.group === "services" &&
      (!q || entry.label.toLowerCase().includes(q) || entry.id.includes(q))
  )
})

const filteredPopular = computed(() => {
  const q = query.value.trim().toLowerCase()
  return curatedEntries.filter(
    (entry) =>
      entry.group === "popular" &&
      (!q || entry.label.toLowerCase().includes(q) || entry.id.includes(q))
  )
})

const filteredSatire = computed(() => {
  const q = query.value.trim().toLowerCase()
  return presetEntries.filter((entry) => entry.group === "satire" && (!q || entry.key.includes(q)))
})

const filteredSaved = computed(() => {
  const q = query.value.trim().toLowerCase()
  return (props.savedNames ?? []).filter((name) => !q || name.toLowerCase().includes(q))
})

const sections = computed(() => {
  const labels = t.value.themes.inspector.presetGroups
  return [
    {
      key: "ours",
      label: labels.ours,
      items: filteredOurs.value.map((entry) => ({
        id: entry.key,
        testId: "studio-preset-" + entry.key,
        label: entry.label,
        swatches: entry.swatches,
        active: !props.activeCuratedId && entry.key === props.modelValue,
        select: () => handleSelectPreset(entry.key)
      }))
    },
    {
      key: "services",
      label: labels.services,
      items: filteredServices.value.map((item) => ({
        id: item.id,
        testId: "studio-curated-" + item.id,
        label: item.label,
        swatches: item.swatches,
        active: props.activeCuratedId === item.id,
        select: () => handleSelectCurated(item.entry)
      }))
    },
    {
      key: "popular",
      label: labels.popular,
      items: filteredPopular.value.map((item) => ({
        id: item.id,
        testId: "studio-curated-" + item.id,
        label: item.label,
        swatches: item.swatches,
        active: props.activeCuratedId === item.id,
        select: () => handleSelectCurated(item.entry)
      }))
    },
    {
      key: "satire",
      label: labels.satire,
      items: filteredSatire.value.map((entry) => ({
        id: entry.key,
        testId: "studio-preset-" + entry.key,
        label: entry.label,
        swatches: entry.swatches,
        active: !props.activeCuratedId && entry.key === props.modelValue,
        select: () => handleSelectPreset(entry.key)
      }))
    }
  ].filter((section) => section.items.length > 0)
})

const handleSelectPreset = (preset: UiPreset) => {
  open.value = false
  query.value = ""
  emit("select", preset)
}

const handleSelectCurated = (theme: CuratedTheme) => {
  open.value = false
  query.value = ""
  emit("selectCurated", theme)
}

const handleSelectSaved = (name: string) => {
  open.value = false
  query.value = ""
  emit("loadSaved", name)
}
</script>

<template>
  <tact-popover
    v-model:open="open"
    align="start"
    width="w-64"
    content-class="p-2"
  >
    <template #trigger>
      <button
        id="studio-preset-select"
        data-testid="studio-preset-select"
        type="button"
        :aria-label="props.label"
        class="border-border-200 bg-surface text-fg hover:border-border-300 focus-visible:ring-primary inline-flex h-(--ui-control-h-sm) w-full cursor-pointer items-center justify-between gap-2 rounded-(--ui-input-radius) border px-2.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
      >
        <span class="flex min-w-0 items-center gap-2">
          <span
            class="inline-flex shrink-0 items-center gap-0.5"
            aria-hidden="true"
          >
            <span
              v-for="(swatch, idx) in activeEntry.swatches.slice(0, 3)"
              :key="idx"
              class="border-border-300 size-2.5 rounded-full border"
              :style="{ backgroundColor: swatch }"
            />
          </span>
          <span class="truncate">{{ activeEntry.label }}</span>
        </span>
        <tact-icon
          :icon="ChevronDown"
          :size="14"
          class="text-fg-500 shrink-0"
        />
      </button>
    </template>

    <div class="space-y-2">
      <tact-search-field
        v-model="query"
        size="sm"
        :placeholder="t.themes.inspector.presetGroups.searchPlaceholder"
        @keydown.down="focusFirstResult"
      />

      <tact-scroll-block
        class="max-h-72"
        type="hover"
      >
        <div
          ref="results"
          class="space-y-0.5 pr-3"
        >
          <template
            v-for="section in sections"
            :key="section.key"
          >
            <div
              class="text-fg-500 border-border-100 mt-2 border-t px-2 pt-2 pb-0.5 text-[11px] font-medium first:mt-0 first:border-t-0 first:pt-1"
            >
              {{ section.label }}
            </div>
            <button
              v-for="item in section.items"
              :key="item.id"
              :data-testid="item.testId"
              :aria-pressed="item.active"
              type="button"
              class="hover:bg-surface-100 focus-visible:ring-primary flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none"
              :class="item.active ? 'bg-surface-100 text-fg font-semibold' : 'text-fg-700'"
              @click="item.select"
            >
              <span class="flex items-center gap-2">
                <span
                  class="inline-flex items-center gap-0.5"
                  aria-hidden="true"
                >
                  <span
                    v-for="(swatch, idx) in item.swatches"
                    :key="idx"
                    class="border-border-300 size-3 rounded-xs border"
                    :style="{ backgroundColor: swatch }"
                  />
                </span>
                <span>{{ item.label }}</span>
              </span>
              <tact-icon
                v-if="item.active"
                :icon="Check"
                :size="14"
                class="text-primary shrink-0"
              />
            </button>
          </template>

          <template v-if="filteredSaved.length">
            <div
              class="text-fg-500 border-border-100 mt-2 border-t px-2 pt-2 pb-0.5 text-[11px] font-medium first:mt-0 first:border-t-0 first:pt-1"
            >
              {{ t.themes.inspector.saved }}
            </div>
            <button
              v-for="name in filteredSaved"
              :key="name"
              type="button"
              class="text-fg-700 hover:bg-surface-100 flex w-full cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors"
              @click="() => handleSelectSaved(name)"
            >
              <span class="truncate">{{ name }}</span>
            </button>
          </template>
        </div>
      </tact-scroll-block>
    </div>
  </tact-popover>
</template>
