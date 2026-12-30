<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { DialogTitle } from "reka-ui"
import { Trash2 } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import TactDialog from "../components/ui/TactDialog.vue"
import TactFormField from "../components/ui/TactFormField.vue"
import TactInput from "../components/ui/TactInput.vue"
import TactSelect from "../components/ui/TactSelect.vue"
import TactTagsInput from "../components/ui/TactTagsInput.vue"
import TactTextarea from "../components/ui/TactTextarea.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"
import type { KanbanCard, KanbanColumn } from "./types"

const { messages } = useAddonConfig("kanban", translations)
const kb = computed(() => messages.value.kanban)
const priorityOptions = computed(() => [
  { value: "low", label: kb.value?.low ?? "Low" },
  { value: "medium", label: kb.value?.medium ?? "Medium" },
  { value: "high", label: kb.value?.high ?? "High" }
])
const props = defineProps<{
  card: KanbanCard | null
  columnId: string
  columns: readonly KanbanColumn[]
}>()

const open = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  save: [payload: { card: KanbanCard; columnId: string }]
  delete: [cardId: string]
}>()

const title = ref("")
const description = ref("")
const priority = ref<NonNullable<KanbanCard["priority"]>>("medium")
const assignee = ref("")
const tags = ref<string[]>([])
const targetColumnId = ref("")
const titleError = ref("")

const columnOptions = computed(() =>
  props.columns.map((col) => ({ value: col.id, label: col.title }))
)

const syncFromProps = () => {
  if (!props.card) return
  title.value = props.card.title
  description.value = props.card.description ?? ""
  priority.value = props.card.priority ?? "medium"
  assignee.value = props.card.assignee ?? ""
  tags.value = [...(props.card.tags ?? [])]
  targetColumnId.value = props.columnId
  titleError.value = ""
}

const handleSave = () => {
  if (!props.card) return
  const trimmed = title.value.trim()
  if (!trimmed) {
    titleError.value = kb.value?.titleRequired ?? "Enter a title"
    return
  }
  emit("save", {
    card: {
      ...props.card,
      title: trimmed,
      description: description.value.trim() || undefined,
      priority: priority.value,
      assignee: assignee.value.trim() || undefined,
      tags: tags.value.length ? [...tags.value] : undefined
    },
    columnId: targetColumnId.value || props.columnId
  })
  open.value = false
}

const handleDelete = () => {
  if (!props.card) return
  emit("delete", props.card.id)
  open.value = false
}

const handleCancel = () => {
  open.value = false
}

watch([open, () => props.card], ([isOpen]) => {
  if (isOpen) syncFromProps()
})
</script>

<template>
  <tact-dialog
    v-model="open"
    max-width="max-w-md"
  >
    <form
      class="space-y-3.5"
      @submit.prevent="handleSave"
    >
      <dialog-title class="text-fg text-base font-semibold">
        {{ kb?.editCard ?? "Edit card" }}
      </dialog-title>

      <tact-form-field
        :label="kb?.title ?? 'Title'"
        required
        :error="titleError || undefined"
      >
        <tact-input
          v-model="title"
          size="sm"
          :placeholder="kb?.taskTitlePlaceholder ?? 'Task title'"
          @update:model-value="titleError = ''"
        />
      </tact-form-field>

      <tact-form-field :label="kb?.description ?? 'Description'">
        <tact-textarea
          v-model="description"
          :rows="3"
          :placeholder="kb?.detailsPlaceholder ?? 'Add details...'"
        />
      </tact-form-field>

      <div class="grid grid-cols-2 gap-3">
        <tact-form-field :label="kb?.column ?? 'Column'">
          <tact-select
            v-model="targetColumnId"
            size="sm"
            width="w-full"
            :label="kb?.column ?? 'Column'"
            hide-label
            :options="columnOptions"
          />
        </tact-form-field>
        <tact-form-field :label="kb?.priority ?? 'Priority'">
          <tact-select
            v-model="priority"
            size="sm"
            width="w-full"
            :label="kb?.priority ?? 'Priority'"
            hide-label
            :options="priorityOptions"
          />
        </tact-form-field>
      </div>

      <tact-form-field :label="kb?.assignee ?? 'Assignee'">
        <tact-input
          v-model="assignee"
          size="sm"
          :placeholder="kb?.assigneePlaceholder ?? 'Maya Lin'"
        />
      </tact-form-field>

      <tact-form-field :label="kb?.tags ?? 'Tags'">
        <tact-tags-input
          v-model="tags"
          :placeholder="kb?.tagPlaceholder ?? 'Add tag...'"
        />
      </tact-form-field>

      <div class="border-border-100 flex items-center justify-between gap-2 border-t pt-3">
        <tact-button
          type="button"
          size="sm"
          color="danger"
          variant="ghost"
          :prepend-icon="Trash2"
          @click="handleDelete"
        >
          {{ kb?.delete ?? "Delete" }}
        </tact-button>

        <div class="flex items-center gap-2">
          <tact-button
            type="button"
            size="sm"
            color="neutral"
            variant="ghost"
            @click="handleCancel"
          >
            {{ messages.common.cancel }}
          </tact-button>
          <tact-button
            type="submit"
            size="sm"
          >
            {{ messages.common.save }}
          </tact-button>
        </div>
      </div>
    </form>
  </tact-dialog>
</template>
