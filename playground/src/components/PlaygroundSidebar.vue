<script setup lang="ts">
import { computed, ref } from "vue"
import {
  Calendar,
  Database,
  FormInput,
  Layers,
  LayoutGrid,
  MessageSquare,
  MousePointerClick,
  SlidersHorizontal
} from "@lucide/vue"
import {
  BaseSidebar,
  BaseSidebarNavGroup,
  BaseSidebarNavItem,
  type SidebarNavItem,
  UiAvatar,
  UiButton
} from "../../../src"

const props = defineProps<{
  open: boolean
  activeSection: string
}>()

const emit = defineEmits<{
  (e: "close"): void
  (e: "navigate", sectionId: string): void
}>()

const COMPONENT_INDEX = [
  { id: "actions", label: "UiButton" },
  { id: "selection", label: "UiCheckbox" },
  { id: "selection", label: "UiStatusBadge" },
  { id: "forms", label: "UiInput" },
  { id: "forms", label: "UiTextarea" },
  { id: "forms", label: "UiSelect" },
  { id: "forms", label: "UiSearchSelect" },
  { id: "menus", label: "UiAvatar" },
  { id: "menus", label: "UiDropdown" },
  { id: "menus", label: "UiScrollBlock" },
  { id: "overlays", label: "UiTabStrip" },
  { id: "overlays", label: "UiPillGroup" },
  { id: "overlays", label: "UiDialog" },
  { id: "data", label: "UiDataTable" },
  { id: "feedback", label: "UiTooltip" },
  { id: "structure", label: "BasePageHeader" },
  { id: "structure", label: "BaseStatGroup" },
  { id: "structure", label: "BaseImagesPanel" },
  { id: "filters", label: "BaseFilterMenu" },
  { id: "filters", label: "BaseDrawer" },
  { id: "dates", label: "UiDateRangePicker" },
  { id: "dates", label: "BaseOptionPickerDialog" },
  { id: "dates", label: "BasePillSwitcher" }
]

const groupOpen = ref(true)
const groupFilter = ref("")
const groupShowAll = ref(false)

const mainNavItems = computed<SidebarNavItem[]>(() => [
  {
    key: "actions",
    label: "Actions",
    icon: MousePointerClick,
    href: "#actions",
    active: props.activeSection === "actions"
  },
  {
    key: "forms-group",
    label: "Forms & inputs",
    icon: FormInput,
    href: "#forms",
    badge: 3,
    children: [
      {
        key: "selection",
        label: "Selection & status",
        href: "#selection",
        active: props.activeSection === "selection"
      },
      {
        key: "forms",
        label: "Form fields",
        href: "#forms",
        active: props.activeSection === "forms"
      },
      {
        key: "dates",
        label: "Dates & pickers",
        href: "#dates",
        active: props.activeSection === "dates"
      }
    ]
  },
  {
    key: "overlays-group",
    label: "Overlays & menus",
    icon: Layers,
    href: "#overlays",
    children: [
      {
        key: "menus",
        label: "Menus & scroll",
        href: "#menus",
        active: props.activeSection === "menus"
      },
      {
        key: "overlays",
        label: "Tabs, pills & dialogs",
        href: "#overlays",
        active: props.activeSection === "overlays"
      },
      {
        key: "filters",
        label: "Filters & drawers",
        href: "#filters",
        badge: 2,
        active: props.activeSection === "filters"
      }
    ]
  },
  {
    key: "data",
    label: "Data display",
    icon: Database,
    href: "#data",
    active: props.activeSection === "data"
  },
  {
    key: "feedback",
    label: "Feedback",
    icon: MessageSquare,
    href: "#feedback",
    active: props.activeSection === "feedback"
  },
  {
    key: "structure",
    label: "Page structure",
    icon: LayoutGrid,
    href: "#structure",
    active: props.activeSection === "structure"
  },
  {
    key: "dates",
    label: "Dates & pickers",
    icon: Calendar,
    href: "#dates",
    active: props.activeSection === "dates"
  }
])

const filteredComponents = computed(() => {
  const q = groupFilter.value.trim().toLowerCase()
  if (!q) return COMPONENT_INDEX
  return COMPONENT_INDEX.filter((item) => item.label.toLowerCase().includes(q))
})

const visibleComponents = computed(() => {
  if (groupShowAll.value || groupFilter.value.trim()) return filteredComponents.value
  return filteredComponents.value.slice(0, 6)
})

const hiddenCount = computed(() =>
  Math.max(0, filteredComponents.value.length - visibleComponents.value.length)
)

const handleSelect = (key: string) => {
  if (key === "forms-group") {
    emit("navigate", "forms")
    return
  }
  if (key === "overlays-group") {
    emit("navigate", "overlays")
    return
  }
  emit("navigate", key)
}

const handleClose = () => {
  emit("close")
}
</script>

<template>
  <base-sidebar
    :open="props.open"
    @close="handleClose"
  >
    <base-sidebar-nav-item
      v-for="item in mainNavItems"
      :key="item.key"
      :item="item"
      @select="handleSelect"
    />

    <div class="border-border-200 my-2 border-t" />

    <p class="text-fg-400 px-3 pt-1 pb-0.5 text-[11px] font-semibold tracking-wide uppercase">
      Directory
    </p>

    <base-sidebar-nav-group
      v-model:open="groupOpen"
      v-model:filter="groupFilter"
      v-model:show-all="groupShowAll"
      label="All components"
      filter-placeholder="Filter components..."
      :count="filteredComponents.length"
      :hidden-count="hiddenCount"
    >
      <ui-button
        v-for="entry in visibleComponents"
        :key="entry.label"
        size="sm"
        class="w-full justify-start"
        :href="`#${entry.id}`"
        :prepend-icon="SlidersHorizontal"
        :variant="props.activeSection === entry.id ? 'secondary' : 'ghost'"
        @click="handleSelect(entry.id)"
      >
        <span class="truncate text-left">{{ entry.label }}</span>
      </ui-button>
    </base-sidebar-nav-group>

    <template #footer>
      <div class="flex items-center gap-3 px-4 py-3">
        <ui-avatar
          compact
          size-class="size-8"
        >
          <template #fallback>UI</template>
        </ui-avatar>
        <div class="min-w-0 flex-1">
          <p class="text-body-sm text-fg truncate font-semibold">Pure UI</p>
          <p class="text-fg-400 truncate text-xs">v1.0.0 · Playground</p>
        </div>
      </div>
    </template>
  </base-sidebar>
</template>
