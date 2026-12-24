<script setup lang="ts">
import { computed, ref } from "vue"
import { DialogTitle } from "reka-ui"
import { ArrowRight, Check, Database, Info, Menu, Pencil, Plus, Search, Trash2 } from "@lucide/vue"
import {
  AppKitProvider,
  BaseCommandPaletteTrigger,
  BaseToastContainer,
  type DataTableSort,
  type SearchSelectOption,
  SkeletonLine,
  type SortDirection,
  type StatusBadgeVariant,
  type TableColumn,
  UiAvatar,
  UiButton,
  UiCard,
  UiCheckbox,
  UiColorPicker,
  UiDataTable,
  UiDialog,
  UiDropdown,
  type UiDropdownItem,
  UiIcon,
  UiInput,
  UiPillGroup,
  UiProgressBar,
  UiScrollBlock,
  UiSearchSelect,
  UiSelect,
  type UiSelectOption,
  UiSpinner,
  UiStatusBadge,
  UiTable,
  UiTableBody,
  UiTableCell,
  UiTableHead,
  UiTableHeader,
  UiTableRow,
  UiTabStrip,
  UiTextarea,
  UiTooltip
} from "../../src"
import { resolveUiKitLocale } from "../../src/locales"
import PlaygroundCommandPalette from "./components/PlaygroundCommandPalette.vue"
import PlaygroundSidebar from "./components/PlaygroundSidebar.vue"
import PlaygroundThemeBar from "./components/PlaygroundThemeBar.vue"
import Wave4BSection from "./sections/Wave4BSection.vue"
import Wave4Section from "./sections/Wave4Section.vue"
import Wave5Section from "./sections/Wave5Section.vue"

interface DemoWorkspaceRow {
  _id: string
  name: string
  membersCount: number
  status: StatusBadgeVariant
  statusLabel: string
}

const checkedA = ref(true)
const checkedB = ref(false)
const checkedDisabled = ref(true)
const standaloneInput = ref("")
const wrappedInput = ref("Acme")
const errorInput = ref("")
const textareaValue = ref("")
const dialogOpen = ref(false)
const activeTab = ref("overview")
const selectedPill = ref("all")
const multiSelectedPills = ref<string[]>(["design", "frontend"])
const selectedRole = ref("")
const selectedSearchItem = ref("violet")
const pickedColor = ref("#7251b5")
const colorPresets = ["#7251b5", "#2563eb", "#059669", "#e11d48", "#d97706", "#475569"]
const lastDropdownAction = ref("none")
const tableLoading = ref(false)
const tableEmpty = ref(false)
const tableSortBy = ref("name")
const tableSortDir = ref<SortDirection>("asc")
const lastClickedRow = ref("none")

const activeLocale = resolveUiKitLocale("en")
const mobileSidebarOpen = ref(false)
const commandPaletteOpen = ref(false)
const activeSection = ref("actions")

const tabOptions = [
  { value: "overview", label: "Overview" },
  { value: "details", label: "Details" },
  { value: "history", label: "History" }
]

const pillOptions = [
  { value: "all", label: "All" },
  { value: "design", label: "Design" },
  { value: "frontend", label: "Frontend" },
  { value: "backend", label: "Backend" },
  { value: "legacy", label: "Legacy (disabled)" }
]

const selectOptions: UiSelectOption[] = [
  { value: "admin", label: "Administrator" },
  { value: "manager", label: "Project Manager" },
  { value: "support", label: "Support Agent" }
]

const searchOptions: SearchSelectOption[] = [
  { value: "violet", label: "Primary Violet", description: "#8e74c4", swatchHex: "#8e74c4" },
  { value: "teal", label: "Secondary Teal", description: "#03dac6", swatchHex: "#03dac6" },
  { value: "amber", label: "Warning Amber", description: "#fb8c00", swatchHex: "#fb8c00" }
]

const dropdownItems: UiDropdownItem[] = [
  { value: "section", label: "Actions", type: "label" },
  { value: "edit", label: "Edit item", icon: Pencil },
  { value: "check", label: "Pinned", checked: true },
  { value: "delete", label: "Delete", icon: Trash2, variant: "danger", separatorBefore: true }
]

const tableColumns: TableColumn[] = [
  { key: "name", label: "Workspace", sortable: true },
  { key: "membersCount", label: "Members", align: "right", sortable: true },
  { key: "status", label: "Status", align: "center" }
]

const rawWorkspaceRows: DemoWorkspaceRow[] = [
  {
    _id: "1",
    name: "Northwind Studio",
    membersCount: 42,
    status: "success",
    statusLabel: "Active"
  },
  { _id: "2", name: "Meridian Labs", membersCount: 19, status: "warning", statusLabel: "Pending" },
  { _id: "3", name: "Solstice Cloud", membersCount: 64, status: "primary", statusLabel: "Verified" }
]

const displayedWorkspaceRows = computed<DemoWorkspaceRow[]>(() => {
  if (tableEmpty.value) return []
  const copy = [...rawWorkspaceRows]
  copy.sort((a, b) => {
    const factor = tableSortDir.value === "asc" ? 1 : -1
    if (tableSortBy.value === "membersCount") {
      return (a.membersCount - b.membersCount) * factor
    }
    return a.name.localeCompare(b.name) * factor
  })
  return copy
})

const handleOpenDialog = () => {
  dialogOpen.value = true
}

const handleCloseDialog = () => {
  dialogOpen.value = false
}

const handleTogglePill = (value: string) => {
  const exists = multiSelectedPills.value.includes(value)
  multiSelectedPills.value = exists
    ? multiSelectedPills.value.filter((item) => item !== value)
    : [...multiSelectedPills.value, value]
}

const handleDropdownSelect = (value: string) => {
  lastDropdownAction.value = value
}

const handleToggleTableLoading = () => {
  tableLoading.value = !tableLoading.value
}

const handleToggleTableEmpty = () => {
  tableEmpty.value = !tableEmpty.value
}

const handleTableSort = (sort: DataTableSort) => {
  tableSortBy.value = sort.sortBy
  tableSortDir.value = sort.sortDirection
}

const handleTableRowClick = (row: DemoWorkspaceRow) => {
  lastClickedRow.value = row.name
}

const handleNavigateSection = (sectionId: string) => {
  activeSection.value = sectionId
  mobileSidebarOpen.value = false
  const target = document.getElementById(sectionId)
  target?.scrollIntoView({ behavior: "smooth", block: "start" })
}

const handleOpenMobileSidebar = () => {
  mobileSidebarOpen.value = true
}

const handleCloseMobileSidebar = () => {
  mobileSidebarOpen.value = false
}

const handleOpenCommandPalette = () => {
  commandPaletteOpen.value = true
}
</script>

<template>
  <app-kit-provider :locale="activeLocale">
    <div class="bg-background text-fg-900 min-h-screen">
      <header
        class="border-border-200 bg-surface fixed top-0 right-0 left-0 z-40 flex h-16 items-center justify-between gap-3 border-b pr-4 pl-2 lg:pl-4"
      >
        <div class="flex items-center gap-2.5">
          <div class="lg:hidden">
            <ui-button
              variant="ghost"
              size="md"
              :icon="Menu"
              aria-label="Toggle navigation"
              @click="handleOpenMobileSidebar"
            />
          </div>

          <a
            class="flex items-center gap-2.5 font-semibold text-fg-900"
            href="#top"
          >
            <span
              class="bg-primary flex size-8 items-center justify-center rounded-lg text-sm font-bold text-white"
            >
              UI
            </span>
            <span class="text-h5 text-fg-900 hidden sm:inline">Pure UI</span>
          </a>
        </div>

        <div class="flex items-center gap-2 sm:gap-3">
          <base-command-palette-trigger
            placeholder="Search components..."
            title="Search components"
            mobile-label="Search components"
            @open="handleOpenCommandPalette"
          />
          <playground-theme-bar />
        </div>
      </header>

      <playground-sidebar
        :open="mobileSidebarOpen"
        :active-section="activeSection"
        @close="handleCloseMobileSidebar"
        @navigate="handleNavigateSection"
      />

      <playground-command-palette
        v-model:open="commandPaletteOpen"
        @navigate="handleNavigateSection"
      />

      <div
        id="top"
        class="min-w-0 pt-16 lg:pl-62"
      >
        <main class="mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-8 lg:px-10 lg:py-10">
          <header class="border-border-200 mb-6 border-b pb-5">
            <p class="text-body-xs text-primary mb-1 font-semibold tracking-wide uppercase">
              Component library
            </p>
            <h1 class="text-h2 text-fg-900">Playground</h1>
          </header>

          <ui-card
            id="actions"
            class="scroll-mt-24 space-y-4 border-border-200 bg-surface shadow-sm"
          >
            <h2 class="text-h4 text-fg-900">UiButton</h2>
            <div class="flex flex-wrap items-center gap-3">
              <ui-button variant="primary">Primary</ui-button>
              <ui-button variant="secondary">Secondary</ui-button>
              <ui-button variant="outline">Outline</ui-button>
              <ui-button variant="ghost">Ghost</ui-button>
              <ui-button variant="danger">Danger</ui-button>
              <ui-button variant="danger-ghost">Danger Ghost</ui-button>
              <ui-button variant="danger-outline">Danger Outline</ui-button>
            </div>

            <div class="flex flex-wrap items-center gap-3">
              <ui-button size="xxs">XXS</ui-button>
              <ui-button size="xs">XS</ui-button>
              <ui-button size="sm">SM</ui-button>
              <ui-button size="md">MD</ui-button>
              <ui-button size="lg">LG</ui-button>
              <ui-button
                :prepend-icon="Plus"
                :append-icon="ArrowRight"
              >
                With icons
              </ui-button>
              <ui-button
                variant="danger-outline"
                :icon="Trash2"
                title="Delete item"
                aria-label="Delete item"
              />
              <ui-button disabled>Disabled</ui-button>
              <ui-button loading>Loading</ui-button>
            </div>
          </ui-card>

          <ui-card
            id="selection"
            class="scroll-mt-24 space-y-4 border-border-200 bg-surface shadow-sm"
          >
            <h2 class="text-h4 text-fg-900">UiCheckbox &amp; UiStatusBadge</h2>
            <div class="flex flex-wrap items-center gap-6">
              <label class="text-body-md flex cursor-pointer items-center gap-2">
                <ui-checkbox
                  id="pg-check-a"
                  v-model="checkedA"
                />
                <span>Checked ({{ checkedA }})</span>
              </label>
              <label class="text-body-md flex cursor-pointer items-center gap-2">
                <ui-checkbox
                  id="pg-check-b"
                  v-model="checkedB"
                />
                <span>Unchecked ({{ checkedB }})</span>
              </label>
              <label class="text-body-md flex items-center gap-2 opacity-60">
                <ui-checkbox
                  id="pg-check-disabled"
                  v-model="checkedDisabled"
                  disabled
                />
                <span>Disabled</span>
              </label>
            </div>

            <div class="flex flex-wrap items-center gap-3">
              <ui-status-badge
                variant="success"
                label="Active"
              />
              <ui-status-badge
                variant="warning"
                label="Pending"
              />
              <ui-status-badge
                variant="danger"
                label="Blocked"
              />
              <ui-status-badge
                variant="primary"
                label="In Review"
              />
              <ui-status-badge
                variant="neutral"
                size="sm"
                label="Draft"
              />
            </div>
          </ui-card>

          <ui-card
            id="forms"
            class="scroll-mt-24 space-y-4 border-border-200 bg-surface shadow-sm"
          >
            <h2 class="text-h4 text-fg-900">Form fields</h2>
            <div class="space-y-6">
              <div class="grid items-start gap-4 sm:grid-cols-3">
                <div class="space-y-2">
                  <p class="text-body-sm font-medium text-fg-600">Input · plain</p>
                  <ui-input
                    v-model="standaloneInput"
                    placeholder="Company name"
                  />
                </div>
                <ui-input
                  v-model="wrappedInput"
                  label="Input · labeled"
                  placeholder="Search company"
                  size="sm"
                  :leading-icon="Search"
                />
                <div class="space-y-2">
                  <p class="text-body-sm font-medium text-fg-600">Input · error</p>
                  <ui-input
                    v-model="errorInput"
                    error="Enter a valid value"
                    placeholder="Invalid value"
                  />
                </div>
              </div>

              <ui-textarea
                v-model="textareaValue"
                label="Textarea · notes"
                placeholder="Write a comment..."
                :rows="2"
              />

              <div class="grid items-start gap-4 sm:grid-cols-3">
                <div class="space-y-2">
                  <p class="text-body-sm font-medium text-fg-600">Select · searchable</p>
                  <ui-select
                    v-model="selectedRole"
                    searchable
                    width="w-full"
                    :options="selectOptions"
                  />
                </div>
                <ui-search-select
                  v-model="selectedSearchItem"
                  label="Search select · swatches"
                  allow-custom
                  :options="searchOptions"
                />
                <ui-color-picker
                  v-model="pickedColor"
                  label="Color picker"
                  show-rgb
                  :presets="colorPresets"
                />
              </div>
            </div>
          </ui-card>

          <ui-card
            id="menus"
            class="scroll-mt-24 space-y-4 border-border-200 bg-surface shadow-sm"
          >
            <h2 class="text-h4 text-fg-900">UiAvatar, UiDropdown &amp; UiScrollBlock</h2>
            <div class="flex flex-wrap items-center gap-6">
              <ui-avatar size-class="size-16" />
              <ui-avatar
                compact
                action-mode="click"
              >
                <template #fallback>DN</template>
              </ui-avatar>
              <div class="flex items-center gap-3">
                <ui-dropdown
                  :items="dropdownItems"
                  @select="handleDropdownSelect"
                />
                <span class="text-body-sm text-fg-500">Last action: {{ lastDropdownAction }}</span>
              </div>
              <ui-scroll-block
                class="border-border-200 rounded-md border p-3"
                height="96px"
                width="240px"
                :offset-x="8"
              >
                <div class="space-y-1 text-xs">
                  <p
                    v-for="idx in 10"
                    :key="idx"
                  >
                    Scrollable row #{{ idx }}
                  </p>
                </div>
              </ui-scroll-block>
            </div>
          </ui-card>

          <ui-card
            id="overlays"
            class="scroll-mt-24 space-y-4 border-border-200 bg-surface shadow-sm"
          >
            <h2 class="text-h4 text-fg-900">UiTabStrip, UiPillGroup &amp; UiDialog</h2>
            <div class="flex flex-wrap items-center gap-4">
              <ui-tab-strip
                v-model="activeTab"
                :options="tabOptions"
              />
              <ui-tab-strip
                v-model="activeTab"
                rounded="sm"
                :options="tabOptions"
              />
              <ui-button
                variant="outline"
                @click="handleOpenDialog"
              >
                Open UiDialog
              </ui-button>
            </div>

            <div class="space-y-2">
              <ui-pill-group
                v-model="selectedPill"
                :options="pillOptions"
                :disabled-values="['legacy']"
              />
              <ui-pill-group
                variant="editor"
                :options="pillOptions"
                :selected-values="multiSelectedPills"
                :disabled-values="['legacy']"
                @toggle="handleTogglePill"
              />
            </div>

            <ui-dialog
              v-model="dialogOpen"
              test-id="pg-dialog"
            >
              <div class="space-y-4">
                <dialog-title class="text-h4 text-fg-900">Dialog Preview</dialog-title>
                <p class="text-body-md text-fg-500">
                  Active tab: {{ activeTab }} · Locale: {{ activeLocale.code }}
                </p>
                <div class="flex justify-end gap-2">
                  <ui-button
                    variant="outline"
                    @click="handleCloseDialog"
                  >
                    {{ activeLocale.messages.common.close }}
                  </ui-button>
                </div>
              </div>
            </ui-dialog>
          </ui-card>

          <ui-card
            id="data"
            class="scroll-mt-24 space-y-4 border-border-200 bg-surface shadow-sm"
          >
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 class="text-h4 text-fg-900">UiDataTable &amp; UiDataTableSkeleton</h2>
                <p class="text-body-sm text-fg-500">Last clicked row: {{ lastClickedRow }}</p>
              </div>
              <div class="flex items-center gap-2">
                <ui-button
                  size="sm"
                  :variant="tableLoading ? 'primary' : 'outline'"
                  @click="handleToggleTableLoading"
                >
                  Loading: {{ tableLoading }}
                </ui-button>
                <ui-button
                  size="sm"
                  :variant="tableEmpty ? 'primary' : 'outline'"
                  @click="handleToggleTableEmpty"
                >
                  Empty: {{ tableEmpty }}
                </ui-button>
              </div>
            </div>

            <ui-data-table
              :columns="tableColumns"
              :rows="displayedWorkspaceRows"
              :loading="tableLoading"
              :sort-by="tableSortBy"
              :sort-direction="tableSortDir"
              :empty-icon="Database"
              empty-description="Adjust filters or add a new workspace."
              @update:sort="handleTableSort"
              @row-click="handleTableRowClick"
            >
              <template #cell-status="{ row }">
                <ui-status-badge
                  size="sm"
                  :variant="row.status"
                  :label="row.statusLabel"
                />
              </template>
              <template #empty-action>
                <ui-button
                  size="sm"
                  @click="handleToggleTableEmpty"
                >
                  Restore rows
                </ui-button>
              </template>
            </ui-data-table>
          </ui-card>

          <ui-card
            id="feedback"
            class="scroll-mt-24 space-y-4 border-border-200 bg-surface shadow-sm"
          >
            <h2 class="text-h4 text-fg-900">Loading, Skeleton, Tooltip &amp; Table</h2>
            <ui-progress-bar />
            <div class="flex flex-wrap items-center gap-6">
              <ui-spinner :size="32" />
              <div class="w-48 space-y-2">
                <skeleton-line class="h-4 w-full" />
                <skeleton-line class="h-3 w-2/3" />
              </div>
              <ui-tooltip
                content="Helpful tooltip text"
                side="right"
              >
                <span class="text-body-md text-fg-700 inline-flex cursor-help items-center gap-1.5">
                  <ui-icon
                    :icon="Info"
                    :size="16"
                  />
                  Hover for tooltip
                </span>
              </ui-tooltip>
              <ui-icon
                class="text-primary-500"
                :icon="Check"
                :size="20"
                :stroke-width="2.2"
              />
            </div>

            <ui-table>
              <ui-table-header>
                <ui-table-row>
                  <ui-table-head>Name</ui-table-head>
                  <ui-table-head>Status</ui-table-head>
                </ui-table-row>
              </ui-table-header>
              <ui-table-body>
                <ui-table-row>
                  <ui-table-cell>Acme Workspace</ui-table-cell>
                  <ui-table-cell>
                    <ui-status-badge
                      variant="success"
                      label="Active"
                      size="sm"
                    />
                  </ui-table-cell>
                </ui-table-row>
              </ui-table-body>
            </ui-table>
          </ui-card>

          <section
            id="structure"
            class="scroll-mt-24 space-y-4"
          >
            <h2 class="text-h3 text-fg-900">Page structure</h2>
            <wave4-section />
          </section>
          <wave4-b-section
            id="filters"
            class="scroll-mt-24"
          />
          <wave5-section
            id="dates"
            class="scroll-mt-24"
          />
        </main>
      </div>
    </div>

    <base-toast-container />
  </app-kit-provider>
</template>
