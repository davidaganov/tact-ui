<script setup lang="ts">
import { computed, ref } from "vue"
import {
  TactButton,
  TactCard,
  TactDataTable,
  TactMenubar,
  TactSearchField,
  TactSplitter,
  TactStatusBadge,
  TactToolbar,
  TactTree
} from "../../../../src"

const selectedNode = ref("sprint-14")
const query = ref("")

const treeItems = [
  {
    value: "workspace",
    label: "TactUI App",
    children: [
      { value: "sprint-14", label: "Sprint 14" },
      { value: "design-tokens", label: "Design Tokens" },
      { value: "mobile-shell", label: "Mobile Shell" }
    ]
  },
  {
    value: "docs",
    label: "Documentation",
    children: [
      { value: "changelog", label: "Changelog" },
      { value: "a11y", label: "Accessibility" }
    ]
  }
]

const menus = [
  {
    value: "file",
    label: "File",
    items: [
      { value: "new", label: "New issue" },
      { value: "export", label: "Export CSV" }
    ]
  },
  {
    value: "view",
    label: "View",
    items: [
      { value: "compact", label: "Compact rows" },
      { value: "split", label: "Split pane" }
    ]
  }
]

const issues = [
  { id: "UI-412", title: "Align modal stacking z-index", owner: "Maya", priority: "High" },
  { id: "UI-415", title: "Add RTL coverage to date pickers", owner: "Leo", priority: "Medium" },
  { id: "UI-419", title: "Virtualize 10k rows in search select", owner: "Nora", priority: "High" },
  { id: "UI-421", title: "Refine dark mode border contrast", owner: "Sam", priority: "Low" }
]

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return issues.filter(
    (row) => !q || row.title.toLowerCase().includes(q) || row.id.toLowerCase().includes(q)
  )
})
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-4 p-6">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <tact-menubar
        data-inspect-component="Menubar"
        label="Application menu"
        :menus="menus"
      />
      <tact-toolbar
        data-inspect-component="Toolbar"
        label="Quick actions"
        :items="[
          { value: 'filter', label: 'Filter' },
          { value: 'group', label: 'Group' },
          { value: 'sort', label: 'Sort' }
        ]"
      />
    </div>

    <tact-card
      data-inspect-component="Card"
      :padding="false"
      class="overflow-hidden"
    >
      <tact-splitter
        data-inspect-component="Splitter"
        label="Resize explorer"
        :default-size="28"
        collapsible
      >
        <template #first>
          <div class="p-3">
            <tact-tree
              data-inspect-component="Tree"
              v-model="selectedNode"
              label="Projects"
              :items="treeItems"
            />
          </div>
        </template>
        <template #second>
          <div class="space-y-3 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="w-full max-w-xs">
                <tact-search-field
                  data-inspect-component="SearchField"
                  v-model="query"
                  size="sm"
                  placeholder="Search issues..."
                />
              </div>
              <tact-button
                data-inspect-component="Button"
                size="sm"
              >
                New issue
              </tact-button>
            </div>
            <tact-data-table
              data-inspect-component="DataTable"
              :rows="filtered"
              :columns="[
                { key: 'id', label: 'ID' },
                { key: 'title', label: 'Issue' },
                { key: 'owner', label: 'Assignee' },
                { key: 'priority', label: 'Priority' }
              ]"
            >
              <template #cell-priority="{ value }">
                <tact-status-badge
                  data-inspect-component="StatusBadge"
                  size="xxs"
                  variant="soft"
                  :color="value === 'High' ? 'danger' : value === 'Medium' ? 'warning' : 'neutral'"
                  :label="String(value)"
                />
              </template>
            </tact-data-table>
          </div>
        </template>
      </tact-splitter>
    </tact-card>
  </div>
</template>
