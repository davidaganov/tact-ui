<script setup lang="ts" generic="T extends MediaManagerFile = MediaManagerFile">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue"
import { Download, Eye, Pencil, Trash2 } from "@lucide/vue"
import { isPendingMediaItem } from "../../../composables/useMediaUpload"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { downloadFileFromUrl } from "../../../lib/file"
import type { MediaManagerFile, MediaManagerItem } from "../../../types"
import TactSkeletonLine from "../../skeleton/TactSkeletonLine.vue"
import TactButton from "../../ui/TactButton.vue"
import TactImagePreviewDialog from "./TactImagePreviewDialog.vue"
import TactImageUndoOverlay from "./TactImageUndoOverlay.vue"

const props = withDefaults(
  defineProps<{
    item: MediaManagerItem<T>
    disabled?: boolean
    readonly?: boolean
    selectable?: boolean
    isSelected?: boolean
    canEdit?: boolean
    canRemove?: boolean
    height?: number
    width?: number
    internalPreview?: boolean
  }>(),
  {
    disabled: false,
    readonly: false,
    selectable: false,
    isSelected: false,
    canEdit: true,
    canRemove: true,
    height: undefined,
    width: undefined,
    internalPreview: true
  }
)

const emit = defineEmits<{
  preview: [url: string, filename: string]
  edit: []
  remove: []
  select: []
}>()

const { messages, resolveMediaUrl } = useUiKitConfig()

const pendingRemoval = ref(false)
const resolvedUrl = ref("")
const isImageLoading = ref(false)
const previewOpen = ref(false)
const imageElement = ref<HTMLImageElement | null>(null)
let ownedBlobUrl: string | null = null
let resolveToken = 0

const revokeOwnedBlobUrl = () => {
  if (ownedBlobUrl) {
    URL.revokeObjectURL(ownedBlobUrl)
    ownedBlobUrl = null
  }
}

const isUploading = computed(() => isPendingMediaItem(props.item) && props.item.uploading)
const uploadError = computed(() => (isPendingMediaItem(props.item) ? props.item.error : undefined))
const label = computed(() => {
  if (props.item.name) return props.item.name
  if (!isPendingMediaItem(props.item) && props.item.file?.name) return props.item.file.name
  return "image"
})

const rootStyle = computed(() => {
  const style: Record<string, string> = {}
  if (props.height != null) style.height = `${props.height}px`
  if (props.width != null) style.width = `${props.width}px`
  return style
})

const markCompleteIfLoaded = async () => {
  await nextTick()
  if (imageElement.value?.complete && imageElement.value.naturalWidth > 0) {
    isImageLoading.value = false
  }
}

watch(
  () =>
    [
      isPendingMediaItem(props.item),
      isPendingMediaItem(props.item)
        ? props.item.previewUrl
        : props.item.url || props.item.fileName || "",
      isPendingMediaItem(props.item) ? undefined : props.item.file,
      resolveMediaUrl.value
    ] as const,
  async ([pending, url, localFile, resolver]) => {
    const token = ++resolveToken
    revokeOwnedBlobUrl()

    if (pending) {
      resolvedUrl.value = url
      isImageLoading.value = false
      return
    }

    if (url) {
      isImageLoading.value = true
      let nextUrl = url
      try {
        if (resolver) nextUrl = await resolver(url)
      } catch {
        // Without a URL the card shows the file name instead of an endless skeleton
        nextUrl = ""
      }
      if (token !== resolveToken) {
        if (nextUrl.startsWith("blob:") && nextUrl !== url) {
          URL.revokeObjectURL(nextUrl)
        }
        return
      }

      if (nextUrl.startsWith("blob:") && nextUrl !== url) {
        ownedBlobUrl = nextUrl
      }

      resolvedUrl.value = nextUrl
      if (!nextUrl) {
        isImageLoading.value = false
        return
      }

      await markCompleteIfLoaded()
      return
    }

    if (localFile && localFile.size > 0) {
      const nextUrl = URL.createObjectURL(localFile)
      ownedBlobUrl = nextUrl
      resolvedUrl.value = nextUrl
      isImageLoading.value = true
      await markCompleteIfLoaded()
      return
    }

    resolvedUrl.value = ""
    isImageLoading.value = false
  },
  { immediate: true }
)

onBeforeUnmount(revokeOwnedBlobUrl)

const handleImageLoaded = () => {
  isImageLoading.value = false
}

const handlePreview = () => {
  if (!resolvedUrl.value) return
  if (props.internalPreview) previewOpen.value = true
  emit("preview", resolvedUrl.value, label.value)
}

const isSelectable = computed(() => props.selectable && !props.readonly && !props.disabled)

const handleCardClick = () => {
  if (isSelectable.value) emit("select")
  else handlePreview()
}

const handleEdit = () => {
  emit("edit")
}

const handleDownload = () => {
  if (!resolvedUrl.value) return
  void downloadFileFromUrl(resolvedUrl.value, label.value)
}

const startRemoval = () => {
  pendingRemoval.value = true
}

const handleConfirmRemove = () => {
  emit("remove")
}
</script>

<template>
  <div
    class="group border-border-200 bg-surface shadow-1 relative min-w-0 max-w-full overflow-hidden rounded-md border"
    :class="[
      props.height == null ? 'h-30' : '',
      props.width == null ? 'w-full' : 'shrink-0',
      props.readonly ? 'cursor-zoom-in' : 'cursor-pointer',
      props.isSelected ? 'ring-primary ring-2 ring-offset-2' : ''
    ]"
    :style="rootStyle"
    @click="handleCardClick"
  >
    <component
      :is="isSelectable ? 'button' : 'div'"
      v-if="resolvedUrl"
      class="focus-visible:ring-primary block size-full cursor-[inherit] rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-inset"
      :type="isSelectable ? 'button' : undefined"
      :aria-pressed="isSelectable ? props.isSelected : undefined"
    >
      <img
        ref="imageElement"
        class="size-full object-cover"
        :src="resolvedUrl"
        :alt="label"
        @load="handleImageLoaded"
        @error="handleImageLoaded"
      />
    </component>
    <span
      v-else-if="!isImageLoading"
      class="text-fg-500 flex size-full items-center justify-center p-3 text-center text-xs break-all"
    >
      {{ label }}
    </span>

    <tact-skeleton-line
      v-if="isUploading || isImageLoading"
      class="pointer-events-none absolute inset-0 z-10 rounded-none"
    />

    <div
      v-if="uploadError"
      class="bg-danger absolute inset-x-0 bottom-0 z-10 px-2 py-1 text-[10px] leading-tight text-danger-on"
    >
      {{ uploadError }}
    </div>

    <div
      v-if="
        !isUploading && !pendingRemoval && (resolvedUrl || (!props.readonly && !props.disabled))
      "
      class="bg-surface/90 absolute top-1 end-1 z-10 flex items-center gap-0.5 rounded-xs p-0.5 shadow-(--ui-elevation-control) transition-opacity pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100"
    >
      <tact-button
        v-if="resolvedUrl"
        type="button"
        variant="ghost"
        size="xxs"
        :icon="true"
        :prepend-icon="Eye"
        :icon-size="14"
        :aria-label="messages.media.preview"
        :title="messages.media.preview"
        @click.stop="handlePreview"
      />
      <tact-button
        v-if="!props.readonly && props.canEdit"
        type="button"
        variant="ghost"
        size="xxs"
        :icon="true"
        :disabled="props.disabled"
        :prepend-icon="Pencil"
        :icon-size="14"
        :aria-label="messages.media.replace"
        :title="messages.media.replace"
        @click.stop="handleEdit"
      />
      <tact-button
        v-if="resolvedUrl"
        type="button"
        variant="ghost"
        size="xxs"
        :icon="true"
        :prepend-icon="Download"
        :icon-size="14"
        :aria-label="messages.media.download"
        :title="messages.media.download"
        @click.stop="handleDownload"
      />
      <tact-button
        v-if="!props.readonly && props.canRemove"
        type="button"
        color="danger"
        variant="ghost"
        size="xxs"
        :icon="true"
        :disabled="props.disabled"
        :prepend-icon="Trash2"
        :icon-size="14"
        :aria-label="messages.media.remove"
        :title="messages.media.remove"
        @click.stop="startRemoval"
      />
    </div>

    <tact-image-undo-overlay
      v-model="pendingRemoval"
      @confirm="handleConfirmRemove"
    />

    <tact-image-preview-dialog
      v-if="props.internalPreview"
      v-model="previewOpen"
      :src="resolvedUrl"
      :filename="label"
      :alt="label"
    />
  </div>
</template>
