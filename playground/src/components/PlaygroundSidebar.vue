<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { SearchX } from "@lucide/vue"
import {
  TactButton,
  TactEmptyState,
  TactSearchField,
  TactSidebar,
  TactSidebarNavGroup,
  TactStatusBadge,
  type UiPreset
} from "../../../src"
import { usePlaygroundI18n } from "../i18n"
import { componentSections } from "../navigation"
import type { CuratedTheme } from "../themeStudio/curatedThemes"
import ThemePresetBar from "./ThemePresetBar.vue"

const props = defineProps<{
  open: boolean
  activeSection: string
  preset: UiPreset
  activeCuratedId?: string
}>()
const emit = defineEmits<{
  close: []
  navigate: [key: string]
  "select-preset": [preset: UiPreset]
  "select-curated": [theme: CuratedTheme]
  "apply-site-theme": []
  "reset-site-theme": []
}>()

const { t, lang } = usePlaygroundI18n()
const filter = ref("")
const openGroups = ref<Record<string, boolean>>({
  "Getting started": true,
  Inputs: true
})

const translateGroup = (group: string) => {
  const map: Record<string, string> = {
    "Getting started": t.value.nav.gettingStarted,
    "Date & Time": lang.value === "ru" ? "Дата и время" : "Date & Time",
    Color: lang.value === "ru" ? "Цвет" : "Color",
    Utilities: lang.value === "ru" ? "Утилиты" : "Utilities",
    Charts: lang.value === "ru" ? "Графики" : "Charts",
    Code: lang.value === "ru" ? "Код" : "Code",
    Editor: lang.value === "ru" ? "Редактор" : "Editor",
    "Table Advanced": lang.value === "ru" ? "Таблицы Advanced" : "Table Advanced",
    "Form Advanced": lang.value === "ru" ? "Формы Advanced" : "Form Advanced",
    Kanban: lang.value === "ru" ? "Канбан" : "Kanban",
    Maps: lang.value === "ru" ? "Карты" : "Maps",
    Motion: lang.value === "ru" ? "Анимации" : "Motion",
    Scheduler: lang.value === "ru" ? "Планировщик" : "Scheduler",
    Inputs: t.value.nav.inputs,
    Navigation: t.value.nav.navigation,
    "Data & Display": t.value.nav.dataDisplay,
    "Typography & Headers": t.value.nav.typographyHeaders,
    Overlays: t.value.nav.overlays,
    "Filters & Media": t.value.nav.filtersMedia,
    "Layouts & Blocks": t.value.nav.layoutsBlocks
  }
  return map[group] ?? group
}

const activeGroup = computed(
  () =>
    componentSections.find((section) =>
      section.items.some((item) => item.id === props.activeSection)
    )?.group ?? "Getting started"
)

const isSearching = computed(() => filter.value.trim().length > 0)

const filteredSections = computed(() => {
  const query = filter.value.trim().toLowerCase()
  return componentSections
    .map((section) => ({
      group: section.group,
      addon: section.addon,
      label: translateGroup(section.group),
      items: section.items
        .map((item) => ({
          ...item,
          displayLabel:
            item.id === "components" ? t.value.nav.overview : item.label.replace(/^Tact/, "")
        }))
        .filter(
          (item) =>
            !query ||
            item.label.toLowerCase().includes(query) ||
            item.displayLabel.toLowerCase().includes(query)
        )
    }))
    .filter((section) => section.items.length > 0)
})

const coreSections = computed(() => filteredSections.value.filter((section) => !section.addon))
const addonSections = computed(() =>
  filteredSections.value.filter((section) => Boolean(section.addon))
)

const isGroupOpen = (group: string) => {
  if (isSearching.value) return true
  return openGroups.value[group] ?? group === activeGroup.value
}

const setGroupOpen = (group: string, value: boolean) => {
  openGroups.value = { ...openGroups.value, [group]: value }
}

const handleClose = () => {
  emit("close")
}

const handleNavigate = (key: string) => {
  filter.value = ""
  emit("navigate", key)
}

watch(
  activeGroup,
  (group) => {
    if (!openGroups.value[group]) {
      openGroups.value = { ...openGroups.value, [group]: true }
    }
  },
  { immediate: true }
)
</script>

<template>
  <tact-sidebar
    width-class="w-80"
    top-offset-class="top-14 h-[calc(100vh-56px)]"
    :open="props.open"
    @close="handleClose"
  >
    <template #header>
      <theme-preset-bar
        class="-mx-4 -mt-3"
        :class="props.activeSection !== 'components' || props.open ? 'mb-3' : '-mb-3 border-b-0'"
        :model-value="props.preset"
        :active-curated-id="props.activeCuratedId"
        @select="(preset) => emit('select-preset', preset)"
        @select-curated="(entry) => emit('select-curated', entry)"
        @apply-site-theme="() => emit('apply-site-theme')"
        @reset-site-theme="() => emit('reset-site-theme')"
      />
      <tact-search-field
        v-if="props.activeSection !== 'components' || props.open"
        v-model="filter"
        size="sm"
        :placeholder="t.nav.filterComponents"
      />
    </template>

    <div
      v-if="filteredSections.length"
      class="space-y-1"
    >
      <tact-sidebar-nav-group
        v-for="section in coreSections"
        :key="section.group"
        :label="section.label"
        :count="section.items.length"
        :open="isGroupOpen(section.group)"
        :show-filter="false"
        @update:open="(value) => setGroupOpen(section.group, value)"
      >
        <tact-button
          v-for="item in section.items"
          :key="item.id"
          size="sm"
          class="w-full justify-start font-normal"
          :href="'#/' + item.id"
          :prepend-icon="item.id === 'components' ? item.icon : undefined"
          :icon-size="16"
          :color="item.id === props.activeSection ? 'primary' : 'neutral'"
          :variant="item.id === props.activeSection ? 'soft' : 'ghost'"
          :aria-current="item.id === props.activeSection ? 'page' : undefined"
          @click.prevent="() => handleNavigate(item.id)"
        >
          <span
            class="truncate text-left"
            :class="item.id === props.activeSection ? 'font-medium' : ''"
          >
            {{ item.displayLabel }}
          </span>
        </tact-button>
      </tact-sidebar-nav-group>

      <div
        v-if="addonSections.length"
        class="border-border-200 mt-3 space-y-1 border-t pt-3"
      >
        <div class="flex items-center justify-between px-2 pb-1">
          <span class="text-fg-500 text-[11px] font-semibold tracking-wider uppercase">
            {{ lang === "ru" ? "Дополнения" : "Add-ons" }}
          </span>
          <tact-status-badge
            size="xxs"
            color="primary"
            variant="soft"
            :label="lang === 'ru' ? 'опционально' : 'optional'"
          />
        </div>

        <tact-sidebar-nav-group
          v-for="section in addonSections"
          :key="section.group"
          :label="section.label"
          :count="section.items.length"
          :open="isGroupOpen(section.group)"
          :show-filter="false"
          @update:open="(value) => setGroupOpen(section.group, value)"
        >
          <tact-button
            v-for="item in section.items"
            :key="item.id"
            size="sm"
            class="w-full justify-start font-normal"
            :href="'#/' + item.id"
            :color="item.id === props.activeSection ? 'primary' : 'neutral'"
            :variant="item.id === props.activeSection ? 'soft' : 'ghost'"
            :aria-current="item.id === props.activeSection ? 'page' : undefined"
            @click.prevent="() => handleNavigate(item.id)"
          >
            <span
              class="truncate text-left"
              :class="item.id === props.activeSection ? 'font-medium' : ''"
            >
              {{ item.displayLabel }}
            </span>
          </tact-button>
        </tact-sidebar-nav-group>
      </div>
    </div>

    <tact-empty-state
      v-else
      :title="t.nav.noMatches"
      :description="t.nav.tryAnotherName"
      :icon="SearchX"
    />
  </tact-sidebar>
</template>
