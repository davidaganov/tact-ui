<script setup lang="ts">
import { computed, ref, watch } from "vue"
import {
  type CommandPaletteDisplayGroup,
  type CommandPaletteDisplayItem,
  type CommandPaletteLabels,
  TactCommandPalette,
  tokenizeSearchQuery
} from "../../../src"
import { usePlaygroundI18n } from "../i18n"
import { groups, pages } from "../navigation"

interface PaletteEntry extends CommandPaletteDisplayItem {
  sectionId: string
  category: string
  keywords: string[]
}

const open = defineModel<boolean>("open", { default: false })

const emit = defineEmits<{
  (e: "navigate", sectionId: string): void
}>()

const { t } = usePlaygroundI18n()

const translateGroup = (group: string) => {
  const map: Record<string, string> = {
    Themes: t.value.nav.themes,
    "Getting started": t.value.nav.gettingStarted,
    Inputs: t.value.nav.inputs,
    Navigation: t.value.nav.navigation,
    "Data & Display": t.value.nav.dataDisplay,
    Overlays: t.value.nav.overlays,
    "Filters & Media": t.value.nav.filtersMedia,
    "Layouts & Blocks": t.value.nav.layoutsBlocks
  }
  return map[group] ?? group
}

const paletteItems = computed<PaletteEntry[]>(() =>
  groups.flatMap((group) =>
    pages
      .filter((item) => item.group === group)
      .map((item) => ({
        id: item.id,
        sectionId: item.id,
        category: translateGroup(group),
        title: item.id === "components" ? t.value.nav.overview : item.label,
        subtitle: item.id.startsWith("component/")
          ? t.value.palette.componentSubtitle
          : translateGroup(group),
        icon: item.icon,
        keywords: [item.id, item.label, group]
      }))
  )
)

const labels = computed<CommandPaletteLabels>(() => ({
  title: t.value.palette.title,
  description: t.value.palette.description,
  placeholder: t.value.palette.placeholder,
  clear: t.value.palette.clear,
  noResultsTitle: t.value.palette.noResultsTitle,
  noResultsDescription: t.value.palette.noResultsDescription,
  hintNavigate: t.value.palette.hintNavigate,
  hintSelect: t.value.palette.hintSelect,
  hintClose: t.value.palette.hintClose,
  itemSingular: t.value.palette.itemSingular,
  itemPlural: t.value.palette.itemPlural
}))

const query = ref("")
const selectedIndex = ref(0)

const filteredItems = computed<PaletteEntry[]>(() => {
  const tokens = tokenizeSearchQuery(query.value)
  if (tokens.length === 0) return paletteItems.value

  return paletteItems.value.filter((item) => {
    const haystack = [item.title, item.subtitle ?? "", item.category, ...item.keywords]
      .join(" ")
      .toLowerCase()
    return tokens.every((token) => haystack.includes(token))
  })
})

const groupedItems = computed<CommandPaletteDisplayGroup<PaletteEntry>[]>(() => {
  const map = new Map<string, { item: PaletteEntry; index: number }[]>()
  filteredItems.value.forEach((item, index) => {
    const bucket = map.get(item.category) ?? []
    bucket.push({ item, index })
    map.set(item.category, bucket)
  })

  return [...map.entries()].map(([category, items]) => ({
    category,
    items
  }))
})

const handleToggle = () => {
  open.value = !open.value
}

const handleNavigateUp = () => {
  if (filteredItems.value.length === 0) return
  selectedIndex.value =
    (selectedIndex.value - 1 + filteredItems.value.length) % filteredItems.value.length
}

const handleNavigateDown = () => {
  if (filteredItems.value.length === 0) return
  selectedIndex.value = (selectedIndex.value + 1) % filteredItems.value.length
}

const handleSelect = (item: PaletteEntry) => {
  open.value = false
  query.value = ""
  emit("navigate", item.sectionId)
}

const handleSelectCurrent = () => {
  const target = filteredItems.value[selectedIndex.value]
  if (target) handleSelect(target)
}

watch(filteredItems, () => {
  selectedIndex.value = 0
})

watch(open, (isOpen) => {
  if (!isOpen) {
    query.value = ""
    selectedIndex.value = 0
  }
})
</script>

<template>
  <tact-command-palette
    v-model:open="open"
    v-model:query="query"
    v-model:selected-index="selectedIndex"
    :labels="labels"
    :items="filteredItems"
    :grouped-items="groupedItems"
    @toggle="handleToggle"
    @navigate-up="handleNavigateUp"
    @navigate-down="handleNavigateDown"
    @select="handleSelect"
    @select-current="handleSelectCurrent"
  />
</template>
