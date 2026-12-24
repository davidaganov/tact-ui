<script setup lang="ts">
import { computed, ref, watch } from "vue"
import {
  Calendar,
  CheckSquare,
  Database,
  FormInput,
  Layers,
  LayoutGrid,
  MessageSquare,
  MousePointerClick,
  SlidersHorizontal
} from "@lucide/vue"
import {
  BaseCommandPalette,
  type CommandPaletteDisplayGroup,
  type CommandPaletteDisplayItem,
  type CommandPaletteLabels,
  tokenizeSearchQuery
} from "../../../src"

interface PaletteEntry extends CommandPaletteDisplayItem {
  sectionId: string
  category: string
  keywords: string[]
}

const open = defineModel<boolean>("open", { default: false })

const emit = defineEmits<{
  (e: "navigate", sectionId: string): void
}>()

const PALETTE_ITEMS: PaletteEntry[] = [
  {
    id: "actions",
    sectionId: "actions",
    category: "Primitives",
    title: "UiButton",
    subtitle: "Primary, secondary, outline, ghost, danger variants & icon buttons",
    icon: MousePointerClick,
    keywords: ["button", "action", "icon", "loading"]
  },
  {
    id: "selection",
    sectionId: "selection",
    category: "Primitives",
    title: "UiCheckbox & UiStatusBadge",
    subtitle: "Checkboxes and semantic status badges",
    icon: CheckSquare,
    keywords: ["checkbox", "badge", "status", "pill"]
  },
  {
    id: "forms",
    sectionId: "forms",
    category: "Forms",
    title: "Form fields",
    subtitle: "UiInput, UiTextarea, UiSelect, UiSearchSelect",
    icon: FormInput,
    keywords: ["input", "textarea", "select", "search", "form"]
  },
  {
    id: "menus",
    sectionId: "menus",
    category: "Navigation",
    title: "UiAvatar, UiDropdown & UiScrollBlock",
    subtitle: "Avatars, dropdown menus and custom scrollbars",
    icon: LayoutGrid,
    keywords: ["avatar", "dropdown", "menu", "scroll"]
  },
  {
    id: "overlays",
    sectionId: "overlays",
    category: "Overlays",
    title: "UiTabStrip, UiPillGroup & UiDialog",
    subtitle: "Tabs, filter/editor pills and modal dialogs",
    icon: Layers,
    keywords: ["tab", "pill", "dialog", "modal"]
  },
  {
    id: "data",
    sectionId: "data",
    category: "Data",
    title: "UiDataTable & Skeleton",
    subtitle: "Sortable table with loading and empty states",
    icon: Database,
    keywords: ["table", "datatable", "skeleton", "sort"]
  },
  {
    id: "feedback",
    sectionId: "feedback",
    category: "Feedback",
    title: "Progress, Spinner & Tooltip",
    subtitle: "Loading indicators, tooltips and basic tables",
    icon: MessageSquare,
    keywords: ["progress", "spinner", "tooltip", "loading"]
  },
  {
    id: "structure",
    sectionId: "structure",
    category: "Layout",
    title: "Page structure & Media",
    subtitle: "Breadcrumbs, headers, stat widgets, pagination, image panel",
    icon: LayoutGrid,
    keywords: ["breadcrumb", "header", "stat", "pagination", "media", "toast", "upload"]
  },
  {
    id: "filters",
    sectionId: "filters",
    category: "Overlays",
    title: "Filters, Confirm Dialog & Drawer",
    subtitle: "BaseFilterMenu, BaseSortingMenu, BaseConfirmDialog, BaseDrawer",
    icon: SlidersHorizontal,
    keywords: ["filter", "sort", "drawer", "confirm"]
  },
  {
    id: "dates",
    sectionId: "dates",
    category: "Forms",
    title: "Dates, Pickers & Pill Switcher",
    subtitle: "DatePicker, DateRangePicker, TimePicker, BaseOptionPickerDialog, BasePillSwitcher",
    icon: Calendar,
    keywords: ["date", "time", "calendar", "picker", "switcher"]
  }
]

const LABELS: CommandPaletteLabels = {
  title: "Search components",
  description: "Jump to any component or section in the playground.",
  placeholder: "Search components, sections, or keywords...",
  clear: "Clear search",
  noResultsTitle: "No matching components",
  noResultsDescription: "Try another keyword such as button, table, drawer, or date.",
  hintNavigate: "Navigate",
  hintSelect: "Jump",
  hintClose: "Close",
  itemSingular: "result",
  itemPlural: "results"
}

const query = ref("")
const selectedIndex = ref(0)

const filteredItems = computed<PaletteEntry[]>(() => {
  const tokens = tokenizeSearchQuery(query.value)
  if (tokens.length === 0) return PALETTE_ITEMS

  return PALETTE_ITEMS.filter((item) => {
    const haystack = [item.title, item.subtitle ?? "", item.category, ...item.keywords]
      .join(" ")
      .toLowerCase()
    return tokens.every((token) => haystack.includes(token))
  })
})

const groupedItems = computed<CommandPaletteDisplayGroup<PaletteEntry>[]>(() => {
  const groups = new Map<string, { item: PaletteEntry; index: number }[]>()
  filteredItems.value.forEach((item, index) => {
    const bucket = groups.get(item.category) ?? []
    bucket.push({ item, index })
    groups.set(item.category, bucket)
  })

  return [...groups.entries()].map(([category, items]) => ({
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
  <base-command-palette
    v-model:open="open"
    v-model:query="query"
    v-model:selected-index="selectedIndex"
    :labels="LABELS"
    :items="filteredItems"
    :grouped-items="groupedItems"
    @toggle="handleToggle"
    @navigate-up="handleNavigateUp"
    @navigate-down="handleNavigateDown"
    @select="handleSelect"
    @select-current="handleSelectCurrent"
  />
</template>
