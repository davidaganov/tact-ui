<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { useMounted } from "@vueuse/core"
import { Download, Eye, FileText, Pencil, Trash2, X } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { downloadFileFromUrl, isImageFile } from "../../../lib/file"
import TactButton from "../../ui/TactButton.vue"
import TactIcon from "../../ui/TactIcon.vue"
import TactImagePreviewDialog from "./TactImagePreviewDialog.vue"

const props = withDefaults(
  defineProps<{
    name: string
    url?: string
    file?: File | null
    mimeType?: string
    removable?: boolean
    editable?: boolean
  }>(),
  {
    url: "",
    file: null,
    mimeType: undefined,
    removable: false,
    editable: undefined
  }
)

const emit = defineEmits<{
  remove: []
  edit: []
}>()

const { messages, resolveMediaUrl } = useUiKitConfig()
const mounted = useMounted()

const previewOpen = ref(false)
const resolvedUrl = ref("")

const isImage = computed(() => isImageFile(props.name, props.file?.type || props.mimeType))
const canEdit = computed(() => props.editable ?? (isImage.value && props.removable))

const openPreview = () => {
  if (!resolvedUrl.value) return
  previewOpen.value = true
}

const handleDownload = () => {
  if (!resolvedUrl.value) return
  void downloadFileFromUrl(resolvedUrl.value, props.name || "attachment")
}

const handleEdit = () => {
  emit("edit")
}

const handleRemove = () => {
  emit("remove")
}

watch(
  [mounted, () => props.file, () => props.url, resolveMediaUrl],
  async ([isMounted, file, url, resolveUrl], _, onCleanup) => {
    if (!isMounted) return

    resolvedUrl.value = ""
    previewOpen.value = false
    let active = true
    let ownedUrl = ""
    onCleanup(() => {
      active = false
      if (ownedUrl) URL.revokeObjectURL(ownedUrl)
    })

    try {
      const source = file
        ? URL.createObjectURL(file)
        : url && resolveUrl && !/^(blob|data):/.test(url)
          ? await resolveUrl(url)
          : url
      if (file || (source.startsWith("blob:") && source !== url)) ownedUrl = source
      if (active) resolvedUrl.value = source
      else if (ownedUrl) URL.revokeObjectURL(ownedUrl)
    } catch {
      if (active) resolvedUrl.value = ""
    }
  }
)
</script>

<template>
  <div
    v-if="isImage"
    class="group border-border-200 bg-surface relative h-30 w-35 shrink-0 overflow-hidden rounded-md border shadow-(--ui-elevation-control)"
  >
    <button
      v-if="resolvedUrl"
      type="button"
      class="h-full w-full cursor-pointer"
      :title="props.name"
      @click="openPreview"
    >
      <img
        class="h-full w-full object-cover"
        loading="lazy"
        :src="resolvedUrl"
        :alt="props.name"
      />
    </button>
    <span
      v-else
      class="text-fg-500 flex h-full items-center justify-center break-all p-3 text-center text-xs"
    >
      {{ props.name }}
    </span>

    <div
      class="bg-surface/90 absolute top-1 right-1 flex items-center gap-0.5 rounded-xs p-0.5 shadow-(--ui-elevation-control) transition-opacity pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100"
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
        @click.stop="openPreview"
      />
      <tact-button
        v-if="canEdit"
        type="button"
        variant="ghost"
        size="xxs"
        :icon="true"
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
        v-if="props.removable"
        type="button"
        color="danger"
        variant="ghost"
        size="xxs"
        :icon="true"
        :prepend-icon="Trash2"
        :icon-size="14"
        :aria-label="messages.media.remove"
        :title="messages.media.remove"
        @click.stop="handleRemove"
      />
    </div>
  </div>

  <div
    v-else
    class="border-border-200 bg-surface text-body-sm text-fg inline-flex max-w-56 items-center gap-1.5 rounded-lg border px-3 py-2"
  >
    <a
      class="hover:text-primary-500 inline-flex min-w-0 items-center gap-2"
      target="_blank"
      rel="noopener noreferrer"
      :href="resolvedUrl || undefined"
      :title="props.name"
    >
      <tact-icon
        :icon="FileText"
        :size="16"
      />
      <span class="truncate">{{ props.name }}</span>
    </a>
    <tact-button
      v-if="canEdit"
      type="button"
      variant="ghost"
      size="xxs"
      :icon="true"
      :prepend-icon="Pencil"
      :icon-size="14"
      :aria-label="messages.media.replace"
      :title="messages.media.replace"
      @click="handleEdit"
    />
    <tact-button
      v-if="props.removable"
      type="button"
      variant="ghost"
      size="xxs"
      :icon="true"
      :prepend-icon="X"
      :icon-size="14"
      :aria-label="messages.media.remove"
      :title="messages.media.remove"
      @click="handleRemove"
    />
  </div>

  <tact-image-preview-dialog
    v-model="previewOpen"
    :src="resolvedUrl"
    :filename="props.name || 'attachment'"
    :alt="props.name"
  />
</template>
