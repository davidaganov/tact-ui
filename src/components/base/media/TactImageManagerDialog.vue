<script setup lang="ts" generic="T extends MediaManagerFile = MediaManagerFile">
import { computed } from "vue"
import { DialogTitle } from "reka-ui"
import { Image as ImageIcon, X } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import type { ImagesPanelMode, MediaManagerFile, MediaManagerItem } from "../../../types"
import TactButton from "../../ui/TactButton.vue"
import TactDialog from "../../ui/TactDialog.vue"
import TactImagesPanel from "./TactImagesPanel.vue"

const props = withDefaults(
  defineProps<{
    items: MediaManagerItem<T>[]
    title?: string
    buttonLabel?: string
    confirmLabel?: string
    columns?: number
    itemHeight?: number
    mode?: ImagesPanelMode
    disabled?: boolean
    canAddMore?: boolean
    canEdit?: boolean
    canRemove?: boolean
    selectable?: boolean
    selectedIndex?: number | null
    error?: string
    isDragging?: boolean
    maxWidth?: string
  }>(),
  {
    title: undefined,
    buttonLabel: undefined,
    confirmLabel: undefined,
    columns: 4,
    itemHeight: 110,
    mode: "edit",
    disabled: false,
    canAddMore: true,
    canEdit: true,
    canRemove: true,
    selectable: false,
    selectedIndex: undefined,
    error: undefined,
    isDragging: false,
    maxWidth: "max-w-2xl"
  }
)

const open = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  add: []
  edit: [item: MediaManagerItem<T>]
  remove: [item: MediaManagerItem<T>]
  select: [item: MediaManagerItem<T>, index: number]
  dragenter: [event: DragEvent]
  dragleave: [event: DragEvent]
  dragover: [event: DragEvent]
  drop: [event: DragEvent]
}>()

const { messages } = useUiKitConfig()

const resolvedButtonLabel = computed(() => props.buttonLabel ?? messages.value.media.imageManager)
const resolvedTitle = computed(() => props.title ?? messages.value.media.selectedImages)
const resolvedConfirmLabel = computed(() => props.confirmLabel ?? messages.value.common.select)

const handleOpen = () => {
  open.value = true
}

const handleClose = () => {
  open.value = false
}

const handleAdd = () => {
  emit("add")
}

const handleEdit = (item: MediaManagerItem<T>) => {
  emit("edit", item)
}

const handleRemove = (item: MediaManagerItem<T>) => {
  emit("remove", item)
}

const handleSelect = (item: MediaManagerItem<T>, index: number) => {
  emit("select", item, index)
}

const handleDragEnter = (event: DragEvent) => {
  emit("dragenter", event)
}

const handleDragLeave = (event: DragEvent) => {
  emit("dragleave", event)
}

const handleDragOver = (event: DragEvent) => {
  emit("dragover", event)
}

const handleDrop = (event: DragEvent) => {
  emit("drop", event)
}
</script>

<template>
  <div>
    <tact-button
      type="button"
      variant="soft"
      class="text-body-md h-11.5 w-full justify-between rounded-sm px-3 font-medium"
      :disabled="props.disabled"
      :prepend-icon="ImageIcon"
      :icon-size="16"
      @click="handleOpen"
    >
      <span class="flex-1 text-start">
        {{ resolvedButtonLabel }}
      </span>
      <span
        v-if="props.items.length > 0"
        class="bg-primary inline-flex h-5 min-w-5 items-center justify-center rounded-(--ui-badge-radius) px-1.5 text-[11px] font-semibold text-(--ui-primary-on)"
      >
        {{ props.items.length }}
      </span>
    </tact-button>

    <tact-dialog
      v-model="open"
      :max-width="props.maxWidth"
    >
      <div class="mb-4 flex items-center justify-between gap-3">
        <dialog-title class="text-h4 text-fg font-bold">
          {{ resolvedTitle }}
        </dialog-title>

        <tact-button
          type="button"
          variant="ghost"
          icon
          size="xs"
          :prepend-icon="X"
          :icon-size="16"
          :aria-label="messages.common.close"
          @click="handleClose"
        />
      </div>

      <tact-images-panel
        class="my-2"
        layout="grid"
        :columns="props.columns"
        :item-height="props.itemHeight"
        :items="props.items"
        :mode="props.mode"
        :disabled="props.disabled"
        :can-add-more="props.canAddMore"
        :can-edit="props.canEdit"
        :can-remove="props.canRemove"
        :selectable="props.selectable"
        :selected-index="props.selectedIndex"
        :error="props.error"
        :is-dragging="props.isDragging"
        @add="handleAdd"
        @edit="handleEdit"
        @remove="handleRemove"
        @select="handleSelect"
        @dragenter="handleDragEnter"
        @dragleave="handleDragLeave"
        @dragover="handleDragOver"
        @drop="handleDrop"
      />

      <div class="mt-4 flex justify-end">
        <tact-button
          type="button"
          variant="solid"
          size="sm"
          class="w-full sm:w-auto sm:min-w-36"
          @click="handleClose"
        >
          {{ resolvedConfirmLabel }}
        </tact-button>
      </div>
    </tact-dialog>
  </div>
</template>
