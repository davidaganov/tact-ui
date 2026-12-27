<script setup lang="ts">
import { DialogTitle } from "reka-ui"
import { Download, X } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { downloadFileFromUrl } from "../../../lib/file"
import TactButton from "../../ui/TactButton.vue"
import TactDialog from "../../ui/TactDialog.vue"

const open = defineModel<boolean>({ default: false })

const props = withDefaults(
  defineProps<{
    src?: string
    filename?: string
    alt?: string
  }>(),
  {
    src: "",
    filename: "image",
    alt: ""
  }
)

const { messages } = useUiKitConfig()

const handleDownload = () => {
  if (!props.src) return
  void downloadFileFromUrl(props.src, props.filename)
}

const handleClose = () => {
  open.value = false
}
</script>

<template>
  <tact-dialog
    v-model="open"
    max-width="max-w-4xl"
    z-index="z-[max(var(--ui-z-preview),var(--ui-z-layer,0))]"
    custom-class="w-fit! overflow-hidden border-0 bg-background p-0!"
    :prevent-open-auto-focus="true"
  >
    <dialog-title class="sr-only">
      {{ messages.media.preview }}
    </dialog-title>

    <div class="relative flex min-h-12 min-w-24 items-center justify-center">
      <img
        v-if="props.src"
        class="block max-h-[82vh] max-w-[min(56rem,calc(100vw-2rem))] rounded-lg object-contain"
        :alt="props.alt"
        :src="props.src"
      />

      <div class="absolute top-2.5 right-2.5 flex items-center gap-1.5">
        <tact-button
          v-if="props.src"
          type="button"
          class="text-fg shadow-2 bg-surface/90 hover:bg-surface rounded-sm"
          variant="ghost"
          size="xs"
          icon
          :prepend-icon="Download"
          :icon-size="16"
          :aria-label="messages.media.download"
          :title="messages.media.download"
          @click="handleDownload"
        />

        <tact-button
          type="button"
          class="text-fg shadow-2 bg-surface/90 hover:bg-surface rounded-sm"
          variant="ghost"
          size="xs"
          icon
          :prepend-icon="X"
          :icon-size="16"
          :aria-label="messages.media.closePreview"
          :title="messages.media.closePreview"
          @click="handleClose"
        />
      </div>
    </div>
  </tact-dialog>
</template>
