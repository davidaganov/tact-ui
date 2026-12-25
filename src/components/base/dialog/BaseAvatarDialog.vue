<script setup lang="ts">
import { DialogClose, DialogDescription, DialogTitle } from "reka-ui"
import { useFileDialog } from "@vueuse/core"
import { Camera, Trash2, Upload, X } from "@lucide/vue"
import UiAvatar from "../../ui/UiAvatar.vue"
import UiButton from "../../ui/UiButton.vue"
import UiDialog from "../../ui/UiDialog.vue"

const props = withDefaults(
  defineProps<{
    avatarUrl?: string | null
    userName: string
    userRole: string
    isLoading?: boolean
    labels: {
      title: string
      close: string
      emptyHint: string
      remove: string
      change: string
      upload: string
    }
  }>(),
  {
    avatarUrl: null,
    isLoading: false
  }
)

const open = defineModel<boolean>({ default: false })
const emit = defineEmits<{
  upload: [file: File]
  remove: []
}>()

const { open: openFileDialog, onChange } = useFileDialog({
  accept: "image/*",
  multiple: false,
  reset: true
})

onChange((files) => {
  const file = files?.item(0)
  if (file?.type.startsWith("image/")) emit("upload", file)
})

const handleSelectFile = () => {
  if (!props.isLoading) openFileDialog()
}

const handleClose = () => {
  if (!props.isLoading) open.value = false
}

const handleRemove = () => {
  if (!props.isLoading) emit("remove")
}

const handleAvatarUpload = (file: File) => emit("upload", file)
</script>

<template>
  <ui-dialog
    v-model="open"
    max-width="max-w-[340px]"
    custom-class="p-4 sm:p-5"
    :prevent-open-auto-focus="true"
  >
    <div class="flex flex-col">
      <div class="flex items-center justify-between gap-2">
        <dialog-title class="text-body-md font-bold text-fg">
          {{ props.labels.title }}
        </dialog-title>
        <dialog-close as-child>
          <ui-button
            variant="ghost"
            icon
            size="xs"
            :prepend-icon="X"
            :icon-size="16"
            :disabled="props.isLoading"
            :aria-label="props.labels.close"
          />
        </dialog-close>
      </div>

      <dialog-description class="sr-only">
        {{ props.userName }}
      </dialog-description>

      <div class="my-3 flex flex-col items-center text-center">
        <ui-avatar
          size-class="size-28"
          :src="props.avatarUrl"
          :alt="props.userName"
          :is-uploading="props.isLoading"
          @upload="handleAvatarUpload"
        />
        <div class="mt-2.5 max-w-full truncate text-body-md font-semibold text-fg">
          {{ props.userName }}
        </div>
        <div class="max-w-full truncate text-body-xs text-fg-500">
          {{ props.userRole }}
        </div>
        <div
          v-if="!props.avatarUrl"
          class="mt-1 text-label-xs text-fg-400"
        >
          {{ props.labels.emptyHint }}
        </div>
      </div>

      <div class="flex items-center justify-center gap-2.5 border-t border-border-100 pt-3.5">
        <ui-button
          v-if="props.avatarUrl"
          color="danger"
          variant="ghost"
          size="sm"
          :prepend-icon="Trash2"
          :icon-size="14"
          :disabled="props.isLoading"
          @click="handleRemove"
        >
          {{ props.labels.remove }}
        </ui-button>
        <ui-button
          v-else
          variant="ghost"
          size="sm"
          :disabled="props.isLoading"
          @click="handleClose"
        >
          {{ props.labels.close }}
        </ui-button>
        <ui-button
          variant="solid"
          size="sm"
          :prepend-icon="props.avatarUrl ? Camera : Upload"
          :icon-size="14"
          :loading="props.isLoading"
          @click="handleSelectFile"
        >
          {{ props.avatarUrl ? props.labels.change : props.labels.upload }}
        </ui-button>
      </div>
    </div>
  </ui-dialog>
</template>
