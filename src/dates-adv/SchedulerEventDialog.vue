<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { DialogTitle } from "reka-ui"
import { Trash2 } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import TactDialog from "../components/ui/TactDialog.vue"
import TactFormField from "../components/ui/TactFormField.vue"
import TactInput from "../components/ui/TactInput.vue"
import TactSelect from "../components/ui/TactSelect.vue"
import TactTextarea from "../components/ui/TactTextarea.vue"
import { useUiKitConfig } from "../composables/useUiKitConfig"
import { colorClasses, toneStyle } from "../lib/appearance"
import type { UiColor } from "../types"
import { formatHour } from "./slots"
import type { SchedulerEvent, SchedulerResource } from "./types"

const COLOR_OPTIONS: readonly UiColor[] = [
  "primary",
  "secondary",
  "success",
  "warning",
  "info",
  "danger"
]

const { messages } = useUiKitConfig()
const text = computed(() => messages.value.scheduler)

const props = defineProps<{
  defaultDate: string
  defaultHour: number
  defaultResourceId?: string
  hours: readonly number[]
  resources?: readonly SchedulerResource[]
  event?: SchedulerEvent | null
}>()

const open = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  create: [event: SchedulerEvent]
  update: [event: SchedulerEvent]
  delete: [eventId: string]
}>()

const title = ref("")
const date = ref(props.defaultDate)
const startHour = ref(String(props.defaultHour))
const duration = ref("1")
const color = ref<UiColor>("primary")
const location = ref("")
const description = ref("")
const resourceId = ref("")
const titleError = ref("")

const isEditing = computed(() => Boolean(props.event))

// The time of an event does not have to be one of the usual options
const withOwn = (values: readonly number[], own: number | undefined) =>
  Array.from(new Set(own === undefined ? values : [...values, own])).sort((a, b) => a - b)

const hourOptions = computed(() =>
  withOwn(props.hours, props.event?.startHour).map((hour) => ({
    value: String(hour),
    label: formatHour(hour)
  }))
)

const durationOptions = computed(() =>
  withOwn([1, 2, 3, 4, 6, 8], props.event?.durationHours).map((hours) => ({
    value: String(hours),
    label: `${hours}${text.value?.hourUnit ?? "h"}`
  }))
)

const resourceOptions = computed(() => [
  { value: "", label: text.value?.none ?? "None" },
  ...(props.resources ?? []).map((resource) => ({
    value: resource.id,
    label: resource.role ? `${resource.name} (${resource.role})` : resource.name
  }))
])

const syncFields = () => {
  const editing = props.event
  if (editing) {
    title.value = editing.title
    date.value = editing.date
    startHour.value = String(editing.startHour)
    duration.value = String(editing.durationHours ?? 1)
    color.value = editing.color ?? "primary"
    location.value = editing.location ?? ""
    description.value = editing.description ?? ""
    resourceId.value = editing.resourceId ?? ""
    titleError.value = ""
    return
  }

  title.value = ""
  date.value = props.defaultDate
  startHour.value = String(props.defaultHour)
  duration.value = "1"
  color.value = "primary"
  location.value = ""
  description.value = ""
  resourceId.value = props.defaultResourceId ?? ""
  titleError.value = ""
}

const handleCancel = () => {
  open.value = false
}

const handleSelectColor = (tone: UiColor) => {
  color.value = tone
}

const handleTitleChange = () => {
  titleError.value = ""
}

const handleDelete = () => {
  if (!props.event) return
  emit("delete", props.event.id)
  open.value = false
}

const handleSubmit = () => {
  const trimmed = title.value.trim()
  if (!trimmed) {
    titleError.value = text.value?.titleRequired ?? "Enter a title"
    return
  }

  const payload: SchedulerEvent = {
    ...props.event,
    id: props.event?.id ?? `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: trimmed,
    date: date.value || props.defaultDate,
    startHour: Number(startHour.value),
    durationHours: Number(duration.value) || 1,
    color: color.value,
    location: location.value.trim() || undefined,
    description: description.value.trim() || undefined,
    resourceId: resourceId.value || undefined
  }

  if (props.event) {
    emit("update", payload)
  } else {
    emit("create", payload)
  }
  open.value = false
}

watch(open, (isOpen) => {
  if (isOpen) syncFields()
})
</script>

<template>
  <tact-dialog
    v-model="open"
    max-width="max-w-md"
    :sr-title="isEditing ? (text?.editEvent ?? 'Edit event') : (text?.newEvent ?? 'New event')"
  >
    <form
      class="space-y-4"
      @submit.prevent="handleSubmit"
    >
      <dialog-title class="text-fg text-base font-semibold">
        {{ isEditing ? (text?.editEvent ?? "Edit event") : (text?.newEvent ?? "New event") }}
      </dialog-title>

      <tact-form-field
        :label="text?.title ?? 'Title'"
        required
        :error="titleError || undefined"
      >
        <tact-input
          v-model="title"
          size="sm"
          :placeholder="text?.titlePlaceholder ?? 'Team standup'"
          @update:model-value="handleTitleChange"
        />
      </tact-form-field>

      <div class="grid grid-cols-3 gap-3">
        <tact-form-field :label="text?.date ?? 'Date'">
          <tact-input
            v-model="date"
            type="date"
            size="sm"
          />
        </tact-form-field>
        <tact-form-field :label="text?.start ?? 'Start'">
          <tact-select
            v-model="startHour"
            size="sm"
            width="w-full"
            :label="text?.start ?? 'Start'"
            hide-label
            :options="hourOptions"
          />
        </tact-form-field>
        <tact-form-field :label="text?.duration ?? 'Duration'">
          <tact-select
            v-model="duration"
            size="sm"
            width="w-full"
            :label="text?.duration ?? 'Duration'"
            hide-label
            :options="durationOptions"
          />
        </tact-form-field>
      </div>

      <div
        class="grid gap-3"
        :class="props.resources?.length ? 'grid-cols-2' : 'grid-cols-1'"
      >
        <tact-form-field :label="text?.location ?? 'Location'">
          <tact-input
            v-model="location"
            size="sm"
            :placeholder="text?.locationPlaceholder ?? 'Studio A or link'"
          />
        </tact-form-field>

        <tact-form-field
          v-if="props.resources?.length"
          :label="text?.resource ?? 'Resource'"
        >
          <tact-select
            v-model="resourceId"
            size="sm"
            width="w-full"
            :label="text?.resource ?? 'Resource'"
            hide-label
            :options="resourceOptions"
          />
        </tact-form-field>
      </div>

      <tact-form-field :label="text?.notes ?? 'Notes'">
        <tact-textarea
          v-model="description"
          size="sm"
          :rows="2"
          :placeholder="text?.notesPlaceholder ?? 'Agenda or attendees...'"
        />
      </tact-form-field>

      <div class="space-y-1.5">
        <span class="text-fg-500 block text-xs font-medium">{{ text?.color ?? "Color" }}</span>
        <div class="flex items-center gap-2">
          <button
            v-for="tone in COLOR_OPTIONS"
            :key="tone"
            type="button"
            class="size-6 cursor-pointer rounded-full bg-(--tone) transition-transform focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary focus-visible:outline-none"
            :style="toneStyle(tone)"
            :class="[
              colorClasses[tone],
              color === tone ? 'ring-fg scale-110 ring-2 ring-offset-2 ring-offset-surface' : ''
            ]"
            :aria-label="`${text?.color ?? 'Color'} ${tone}`"
            :aria-pressed="color === tone"
            @click="() => handleSelectColor(tone)"
          />
        </div>
      </div>

      <div class="flex items-center justify-between gap-2 pt-1">
        <div>
          <tact-button
            v-if="isEditing"
            type="button"
            size="sm"
            color="danger"
            variant="ghost"
            :prepend-icon="Trash2"
            @click="handleDelete"
          >
            {{ text?.delete ?? "Delete" }}
          </tact-button>
        </div>

        <div class="flex items-center gap-2">
          <tact-button
            type="button"
            size="sm"
            color="neutral"
            variant="ghost"
            @click="handleCancel"
          >
            {{ text?.cancel ?? "Cancel" }}
          </tact-button>
          <tact-button
            type="submit"
            size="sm"
          >
            {{ isEditing ? (text?.save ?? "Save") : (text?.add ?? "Add") }}
          </tact-button>
        </div>
      </div>
    </form>
  </tact-dialog>
</template>
