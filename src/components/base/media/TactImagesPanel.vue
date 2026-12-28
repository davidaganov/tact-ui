<script setup lang="ts" generic="T extends MediaManagerFile = MediaManagerFile">
import { type Component, computed, ref } from "vue"
import { Camera } from "@lucide/vue"
import { isPendingMediaItem } from "../../../composables/useMediaUpload"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import type {
  ImagesPanelLayout,
  ImagesPanelMode,
  MediaManagerFile,
  MediaManagerItem
} from "../../../types"
import TactIcon from "../../ui/TactIcon.vue"
import TactImageItem from "./TactImageItem.vue"
import TactImagePreviewDialog from "./TactImagePreviewDialog.vue"
import TactUploadDropzone from "./TactUploadDropzone.vue"

const GRID_COLUMNS_MAP: Record<number, string> = {
  2: "grid-cols-2",
  3: "grid-cols-2 sm:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-4",
  5: "grid-cols-2 sm:grid-cols-5"
}

const props = withDefaults(
  defineProps<{
    items: MediaManagerItem<T>[]
    layout?: ImagesPanelLayout
    columns?: number
    itemHeight?: number
    itemWidth?: number
    mode?: ImagesPanelMode
    disabled?: boolean
    canAddMore?: boolean
    canEdit?: boolean
    canRemove?: boolean
    selectable?: boolean
    selectedIndex?: number | null
    error?: string
    isDragging?: boolean
    scrollOffsetY?: number
    compactButtonWidthClass?: string
    icon?: Component
    iconSize?: number
  }>(),
  {
    layout: "row",
    columns: 4,
    itemHeight: 120,
    itemWidth: undefined,
    mode: "edit",
    disabled: false,
    canAddMore: true,
    canEdit: true,
    canRemove: true,
    selectable: false,
    selectedIndex: undefined,
    error: undefined,
    isDragging: false,
    scrollOffsetY: 10,
    compactButtonWidthClass: "w-35",
    icon: undefined,
    iconSize: 28
  }
)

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

const previewOpen = ref(false)
const previewUrl = ref("")
const previewFilename = ref("")
const internalSelectedKey = ref<string | null>(null)

const resolvedIcon = computed(() => props.icon ?? Camera)
const isEditMode = computed(() => props.mode === "edit")
const effectiveCanAdd = computed(() => isEditMode.value && props.canAddMore)
const effectiveCanEdit = computed(() => isEditMode.value && props.canEdit)
const effectiveCanRemove = computed(() => isEditMode.value && props.canRemove)
const isReadonly = computed(() => props.mode === "view")
const resolvedItemWidth = computed(() =>
  props.itemWidth !== undefined ? props.itemWidth : props.layout === "grid" ? undefined : 140
)
const containerLayoutClass = computed(() => {
  if (props.layout === "wrap") return "flex flex-wrap gap-3"
  return `grid gap-3 ${GRID_COLUMNS_MAP[props.columns] ?? GRID_COLUMNS_MAP[4]}`
})

const resolveBaseKey = (item: MediaManagerItem<T>, index: number): string => {
  if (isPendingMediaItem(item)) return item.pendingId
  if (item.url) return item.url
  if (item.fileName) return item.fileName
  if (item.file) return `${item.file.name}-${item.file.size}-${item.file.lastModified}`
  return `item-${index}`
}

/**
 * Keys must not depend on the item's position: removing one tile shifts the others, and a
 * position-based key remounts them, which drops their pending-removal (undo countdown) state.
 * A suffix is added only to repeated keys, counted per occurrence.
 */
const itemKeys = computed<string[]>(() => {
  const seen = new Map<string, number>()
  return props.items.map((item, index) => {
    const base = resolveBaseKey(item, index)
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    return count === 0 ? base : `${base}#${count}`
  })
})

const activeSelectedIndex = computed(() => {
  if (props.selectedIndex !== undefined) return props.selectedIndex
  return internalSelectedKey.value === null ? -1 : itemKeys.value.indexOf(internalSelectedKey.value)
})

const openPreview = (url: string, filename = "") => {
  previewUrl.value = url
  previewFilename.value = filename
  previewOpen.value = true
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
  if (!props.selectable || props.disabled || isReadonly.value) return
  if (props.selectedIndex === undefined) {
    const key = itemKeys.value[index] ?? null
    internalSelectedKey.value = internalSelectedKey.value === key ? null : key
  }
  emit("select", item, index)
}

const handleDragEnter = (event: DragEvent) => {
  if (isEditMode.value) emit("dragenter", event)
}

const handleDragLeave = (event: DragEvent) => {
  if (isEditMode.value) emit("dragleave", event)
}

const handleDragOver = (event: DragEvent) => {
  if (!isEditMode.value) return
  event.preventDefault()
  emit("dragover", event)
}

const handleDrop = (event: DragEvent) => {
  if (isEditMode.value) emit("drop", event)
}
</script>

<template>
  <div class="flex w-full min-w-0 max-w-full flex-col gap-2">
    <tact-upload-dropzone
      v-if="props.layout === 'row'"
      :is-dragging="props.isDragging"
      :can-add-more="effectiveCanAdd"
      :has-items="props.items.length > 0"
      :disabled="props.disabled"
      :error="props.error"
      :icon="resolvedIcon"
      :icon-size="props.iconSize"
      :scroll-offset-y="props.scrollOffsetY"
      :compact-button-width-class="props.compactButtonWidthClass"
      :add-aria-label="messages.media.add"
      @add="handleAdd"
      @dragenter="handleDragEnter"
      @dragleave="handleDragLeave"
      @dragover="handleDragOver"
      @drop="handleDrop"
    >
      <tact-image-item
        v-for="(item, index) in props.items"
        :key="itemKeys[index]"
        :item="item"
        :width="resolvedItemWidth"
        :height="props.itemHeight"
        :disabled="props.disabled"
        :readonly="isReadonly"
        :selectable="props.selectable"
        :is-selected="!isReadonly && activeSelectedIndex === index"
        :can-edit="effectiveCanEdit"
        :can-remove="effectiveCanRemove"
        :internal-preview="false"
        @preview="openPreview"
        @edit="handleEdit(item)"
        @remove="handleRemove(item)"
        @select="handleSelect(item, index)"
      />
    </tact-upload-dropzone>

    <template v-else>
      <div
        class="w-full min-w-0 rounded-(--ui-card-radius) transition-colors duration-fast"
        :class="[
          containerLayoutClass,
          props.isDragging && props.items.length > 0 ? 'bg-primary-50/30' : ''
        ]"
        @dragenter="handleDragEnter"
        @dragleave="handleDragLeave"
        @dragover="handleDragOver"
        @drop="handleDrop"
      >
        <button
          v-if="effectiveCanAdd"
          type="button"
          class="bg-surface text-primary hover:border-primary hover:bg-primary-50/40 focus-visible:ring-primary relative flex cursor-pointer items-center justify-center rounded-md border-2 border-dashed transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          :class="[
            props.isDragging
              ? 'border-primary bg-primary-50/60'
              : props.error
                ? 'border-danger'
                : 'border-border-200',
            props.layout === 'wrap' ? 'w-35 shrink-0' : 'w-full'
          ]"
          :style="{ height: `${props.itemHeight}px` }"
          :disabled="props.disabled"
          :aria-label="messages.media.add"
          @click="handleAdd"
        >
          <tact-icon
            :icon="resolvedIcon"
            :size="props.iconSize"
          />
        </button>

        <tact-image-item
          v-for="(item, index) in props.items"
          :key="itemKeys[index]"
          :item="item"
          :width="resolvedItemWidth"
          :height="props.itemHeight"
          :disabled="props.disabled"
          :readonly="isReadonly"
          :selectable="props.selectable"
          :is-selected="!isReadonly && activeSelectedIndex === index"
          :can-edit="effectiveCanEdit"
          :can-remove="effectiveCanRemove"
          :internal-preview="false"
          @preview="openPreview"
          @edit="handleEdit(item)"
          @remove="handleRemove(item)"
          @select="handleSelect(item, index)"
        />
      </div>

      <p
        v-if="props.error"
        class="text-danger-ink text-xs"
      >
        {{ props.error }}
      </p>
    </template>

    <tact-image-preview-dialog
      v-model="previewOpen"
      :src="previewUrl"
      :filename="previewFilename || 'image'"
      :alt="previewFilename"
    />
  </div>
</template>
