<script setup lang="ts">
import { ref } from "vue"
import {
  BaseConfirmDialog,
  BaseDrawer,
  BaseDrawerActions,
  BaseDrawerBody,
  BaseFilterMenu,
  BaseSortingMenu,
  type FilterFieldDefinition,
  type FilterValues,
  type SortOption,
  type SortValue,
  UiButton,
  UiCard,
  UiCheckbox,
  UiInput,
  useToast
} from "../../../src"

const toast = useToast()

const confirmOpen = ref(false)
const confirmLoading = ref(false)
const drawerOpen = ref(false)
const drawerHasChanges = ref(false)
const drawerName = ref("Partner Support Tier")

const sortValue = ref<SortValue>({ field: "name", order: "asc" })
const sortOptions: SortOption[] = [
  { label: "Name", value: "name" },
  { label: "Created", value: "createdAt" },
  { label: "Status", value: "status" }
]

const filterValues = ref<FilterValues>({
  status: "all",
  region: "all",
  search: "",
  minItems: "",
  maxItems: "",
  tags: ""
})

const filterFields: FilterFieldDefinition[] = [
  {
    key: "status",
    label: "Status",
    type: "select",
    options: [
      { label: "All", value: "all" },
      { label: "Active", value: "active" },
      { label: "Suspended", value: "suspended" }
    ]
  },
  {
    key: "search",
    label: "Keyword",
    type: "text",
    placeholder: "Search keyword..."
  },
  {
    key: "itemsRange",
    label: "Team size",
    type: "number-range",
    minKey: "minItems",
    maxKey: "maxItems",
    minValue: 0
  },
  {
    key: "tags",
    label: "Features",
    type: "checkbox-group",
    options: [
      { label: "Analytics", value: "analytics" },
      { label: "Priority support", value: "priority" }
    ]
  },
  {
    key: "region",
    label: "Region (custom slot)",
    type: "custom",
    defaultValue: "all"
  }
]

const handleConfirm = () => {
  toast.success("Action confirmed.")
}

const handleSaveDrawer = () => {
  drawerHasChanges.value = false
  drawerOpen.value = false
  toast.success(`Saved "${drawerName.value}".`)
}
</script>

<template>
  <ui-card class="space-y-4 border-border-200 bg-surface shadow-sm">
    <h2 class="text-h4 text-fg-900">Filters, dialogs and drawers</h2>

    <div class="flex flex-wrap items-center gap-3">
      <ui-button
        variant="danger-outline"
        @click="confirmOpen = true"
      >
        Open Confirm Dialog
      </ui-button>

      <ui-button
        variant="primary"
        @click="drawerOpen = true"
      >
        Open Drawer
      </ui-button>

      <base-filter-menu
        v-model="filterValues"
        :fields="filterFields"
        :default-values="{
          status: 'all',
          region: 'all',
          search: '',
          minItems: '',
          maxItems: '',
          tags: ''
        }"
      >
        <template #field-region="{ field, value, update }">
          <div>
            <label class="text-body-sm text-fg-500 mb-1.5 block leading-none font-semibold">
              {{ field.label }}
            </label>
            <ui-input
              size="sm"
              :model-value="value"
              placeholder="Custom slotted control"
              @update:model-value="(val) => update(String(val))"
            />
          </div>
        </template>
      </base-filter-menu>

      <base-sorting-menu
        v-model="sortValue"
        :options="sortOptions"
      />
    </div>

    <p class="text-body-sm text-fg-500">Sort: {{ sortValue.field }} · {{ sortValue.order }}</p>

    <base-confirm-dialog
      v-model="confirmOpen"
      title="Delete partner configuration?"
      subtitle="This action cannot be undone."
      confirm-text="Delete"
      :loading="confirmLoading"
      @confirm="handleConfirm"
    />

    <base-drawer
      v-model="drawerOpen"
      title="Partner configuration"
      description="General settings"
      :close-confirm="drawerHasChanges"
    >
      <base-drawer-body class="gap-4">
        <ui-input
          v-model="drawerName"
          label="Config name"
          @update:model-value="drawerHasChanges = true"
        />
        <label class="text-body-sm flex cursor-pointer items-center gap-2">
          <ui-checkbox
            id="pg-drawer-dirty"
            v-model="drawerHasChanges"
          />
          <span>Simulate unsaved changes (triggers close confirm)</span>
        </label>

        <base-drawer-actions layout="grid">
          <ui-button
            variant="outline"
            @click="drawerOpen = false"
          >
            Cancel
          </ui-button>
          <ui-button
            variant="primary"
            @click="handleSaveDrawer"
          >
            Save
          </ui-button>
        </base-drawer-actions>
      </base-drawer-body>
    </base-drawer>
  </ui-card>
</template>
