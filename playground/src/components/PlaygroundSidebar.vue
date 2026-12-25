<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { SearchX } from "@lucide/vue"
import {
  TactButton,
  TactEmptyState,
  TactSearchField,
  TactSidebar,
  TactSidebarNavGroup
} from "../../../src"
import { usePlaygroundI18n } from "../i18n"
import { componentSections } from "../navigation"

const props = defineProps<{ open: boolean; activeSection: string }>()
const emit = defineEmits<{ close: []; navigate: [key: string] }>()

const { t } = usePlaygroundI18n()
const filter = ref("")
const openGroups = ref<Record<string, boolean>>({
  "Getting started": true,
  Inputs: true
})

const translateGroup = (group: string) => {
  const map: Record<string, string> = {
    "Getting started": t.value.nav.gettingStarted,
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
      label: translateGroup(section.group),
      items: section.items
        .map((item) => ({
          ...item,
          displayLabel: item.id === "components" ? t.value.nav.overview : item.label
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
    width-class="w-64"
    top-offset-class="top-14 h-[calc(100vh-56px)]"
    :open="props.open"
    @close="handleClose"
  >
    <template #header>
      <tact-search-field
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
        v-for="section in filteredSections"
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
          class="h-8 w-full justify-start font-normal"
          :href="'#/' + item.id"
          :prepend-icon="item.icon"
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
    </div>

    <tact-empty-state
      v-else
      :title="t.nav.noMatches"
      :description="t.nav.tryAnotherName"
      :icon="SearchX"
    />
  </tact-sidebar>
</template>
