<script setup lang="ts">
import { computed, ref } from "vue"
import { Layers, Plus, X } from "@lucide/vue"
import TactSearchField from "../components/base/filter/TactSearchField.vue"
import TactButton from "../components/ui/TactButton.vue"
import TactInput from "../components/ui/TactInput.vue"
import TactSelect from "../components/ui/TactSelect.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"

export type KanbanSwimlaneMode = "none" | "priority" | "assignee"

const props = defineProps<{
  tags: readonly string[]
  assignees: readonly string[]
  disabled: boolean
  allowAddColumn: boolean
}>()

const search = defineModel<string>("search", { default: "" })
const selectedTag = defineModel<string>("tag", { default: "" })
const selectedAssignee = defineModel<string>("assignee", { default: "" })
const swimlanes = defineModel<KanbanSwimlaneMode>("swimlanes", { default: "none" })

const emit = defineEmits<{
  "add-column": [title: string]
}>()

const addingColumn = ref(false)
const newColumnTitle = ref("")

const { messages } = useAddonConfig("kanban", translations)
const kb = computed(() => messages.value.kanban)
const swimlaneOptions = computed(() => [
  { value: "none", label: kb.value?.noSwimlanes ?? "No swimlanes" },
  { value: "priority", label: kb.value?.byPriority ?? "By priority" },
  { value: "assignee", label: kb.value?.byAssignee ?? "By assignee" }
])

const tagOptions = computed(() => [
  { value: "", label: kb.value?.allTags ?? "All tags" },
  ...props.tags.map((tag) => ({ value: tag, label: tag }))
])

const assigneeOptions = computed(() => [
  { value: "", label: kb.value?.allAssignees ?? "All assignees" },
  ...props.assignees.map((name) => ({ value: name, label: name }))
])

const hasActiveFilters = computed(() =>
  Boolean(search.value.trim() || selectedTag.value || selectedAssignee.value)
)

const handleClearFilters = () => {
  search.value = ""
  selectedTag.value = ""
  selectedAssignee.value = ""
}

const handleOpenAddColumn = () => {
  addingColumn.value = true
  newColumnTitle.value = ""
}

const handleSubmitColumn = () => {
  const trimmed = newColumnTitle.value.trim()
  if (!trimmed) return
  emit("add-column", trimmed)
  addingColumn.value = false
  newColumnTitle.value = ""
}

const handleCancelColumn = () => {
  addingColumn.value = false
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-1.5">
    <tact-search-field
      v-model="search"
      size="sm"
      class="min-w-36 flex-1 sm:max-w-44"
      :placeholder="kb?.filterPlaceholder ?? 'Filter cards...'"
    />

    <tact-select
      v-if="props.tags.length"
      v-model="selectedTag"
      size="sm"
      :label="kb?.tagFilter ?? 'Tag filter'"
      hide-label
      :options="tagOptions"
    />

    <tact-select
      v-if="props.assignees.length"
      v-model="selectedAssignee"
      size="sm"
      :label="kb?.assigneeFilter ?? 'Assignee filter'"
      hide-label
      :options="assigneeOptions"
    />

    <tact-button
      v-if="hasActiveFilters"
      size="xs"
      color="neutral"
      variant="ghost"
      :icon="X"
      :aria-label="kb?.clearFilters ?? 'Clear filters'"
      :title="kb?.clearFilters ?? 'Clear filters'"
      @click="handleClearFilters"
    />

    <div class="ms-auto flex flex-wrap items-center gap-2">
      <tact-select
        v-model="swimlanes"
        size="sm"
        :label="kb?.swimlanes ?? 'Swimlanes'"
        hide-label
        :prepend-icon="Layers"
        :options="swimlaneOptions"
      />

      <template v-if="props.allowAddColumn && !props.disabled">
        <form
          v-if="addingColumn"
          class="flex items-center gap-1"
          @submit.prevent="handleSubmitColumn"
        >
          <tact-input
            v-model="newColumnTitle"
            size="sm"
            class="w-36"
            :placeholder="kb?.columnNamePlaceholder ?? 'Column name'"
            @keydown.esc="handleCancelColumn"
          />
          <tact-button
            type="submit"
            size="xs"
            :disabled="!newColumnTitle.trim()"
          >
            {{ kb?.add ?? "Add" }}
          </tact-button>
          <tact-button
            type="button"
            size="xs"
            color="neutral"
            variant="ghost"
            :icon="X"
            :aria-label="kb?.cancelAddColumn ?? 'Cancel adding column'"
            @click="handleCancelColumn"
          />
        </form>
        <tact-button
          v-else
          size="sm"
          color="neutral"
          variant="outline"
          :prepend-icon="Plus"
          @click="handleOpenAddColumn"
        >
          {{ kb?.column ?? "Column" }}
        </tact-button>
      </template>
    </div>
  </div>
</template>
