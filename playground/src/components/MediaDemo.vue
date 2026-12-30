<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, ref } from "vue"
import { TactAvatar, TactAvatarDialog, TactButton, TactDialog } from "../../../src"
import { TactAudioWaveform } from "../../../src/media/audio"
import type { CropperResult } from "../../../src/media/cropper"
import { TactVideoPlayer } from "../../../src/media/video"

const TactImageCropper = defineAsyncComponent(
  () => import("../../../src/media/cropper/TactImageCropper.vue")
)

const props = defineProps<{
  name: string
  options: Record<string, unknown>
}>()

const sampleImageUrl = `${import.meta.env.BASE_URL}media-sample.svg`
const sampleVideoUrl = `${import.meta.env.BASE_URL}big-buck-bunny.mp4`
const sampleSubtitles = [
  {
    src: `${import.meta.env.BASE_URL}media-sample-en.vtt`,
    label: "English",
    srclang: "en",
    default: true
  },
  {
    src: `${import.meta.env.BASE_URL}media-sample-ru.vtt`,
    label: "Русский",
    srclang: "ru"
  }
]
const croppedPreviewUrl = ref<string | null>(null)
const croppedMeta = ref<string>("")
const avatarUrl = ref<string | null>(null)
const avatarDialogOpen = ref(false)
const cropDialogOpen = ref(false)
const pendingAvatarFile = ref<File | null>(null)

const sampleChapters = [
  { id: "intro", title: "0:00 Intro", startTime: 0, endTime: 3 },
  { id: "forest", title: "0:03 Forest", startTime: 3, endTime: 7 },
  { id: "finale", title: "0:07 Finale", startTime: 7 }
]

const avatarLabels = {
  title: "Profile avatar",
  close: "Close",
  emptyHint: "Upload a photo to crop",
  remove: "Remove",
  change: "Change",
  upload: "Upload"
}

const activeAvatarUrl = computed(() => avatarUrl.value ?? croppedPreviewUrl.value)

const cropperBindings = computed(() => {
  const { src, ...rest } = props.options
  return {
    ...rest,
    src: typeof src === "string" && src.trim() ? src : sampleImageUrl
  }
})

const videoBindings = computed(() => {
  const { src, chapters, poster, subtitles, ...rest } = props.options
  return {
    ...rest,
    src: typeof src === "string" && src.trim() ? src : sampleVideoUrl,
    poster: typeof poster === "string" && poster.trim() ? poster : undefined,
    chapters: Array.isArray(chapters) ? chapters : sampleChapters,
    subtitles: Array.isArray(subtitles) ? subtitles : sampleSubtitles
  }
})

const audioBindings = computed(() => {
  const { src, ...rest } = props.options
  return {
    ...rest,
    src: typeof src === "string" && src.trim() ? src : sampleVideoUrl
  }
})

const handleCropConfirm = (result: CropperResult) => {
  if (croppedPreviewUrl.value) URL.revokeObjectURL(croppedPreviewUrl.value)
  croppedPreviewUrl.value = URL.createObjectURL(result.blob)
  avatarUrl.value = null
  croppedMeta.value = `${result.width}x${result.height} · ${result.mimeType} · ${Math.max(1, Math.round(result.blob.size / 1024))} KB`
}

const handleAvatarUpload = (file: File) => {
  pendingAvatarFile.value = file
  avatarDialogOpen.value = false
  cropDialogOpen.value = true
}

const handleAvatarCropConfirm = (result: CropperResult) => {
  if (avatarUrl.value) URL.revokeObjectURL(avatarUrl.value)
  avatarUrl.value = URL.createObjectURL(result.blob)
  cropDialogOpen.value = false
  pendingAvatarFile.value = null
}

const handleAvatarCropCancel = () => {
  cropDialogOpen.value = false
  pendingAvatarFile.value = null
}

const handleRemoveAvatar = () => {
  if (avatarUrl.value) URL.revokeObjectURL(avatarUrl.value)
  if (croppedPreviewUrl.value) URL.revokeObjectURL(croppedPreviewUrl.value)
  avatarUrl.value = null
  croppedPreviewUrl.value = null
  croppedMeta.value = ""
}

onBeforeUnmount(() => {
  if (avatarUrl.value) URL.revokeObjectURL(avatarUrl.value)
  if (croppedPreviewUrl.value) URL.revokeObjectURL(croppedPreviewUrl.value)
})
</script>

<template>
  <div class="w-full min-w-0 space-y-4">
    <template v-if="props.name === 'TactImageCropper'">
      <tact-image-cropper
        v-bind="cropperBindings"
        @confirm="handleCropConfirm"
      />

      <div
        class="flex flex-wrap items-center justify-between gap-3 rounded-(--ui-card-radius) border border-border-200 bg-surface p-3"
      >
        <div class="flex items-center gap-3">
          <tact-avatar
            size-class="size-11"
            :src="activeAvatarUrl"
            alt="Cropped avatar"
          />
          <img
            v-if="croppedPreviewUrl"
            :src="croppedPreviewUrl"
            alt="Exported image"
            class="size-11 border border-border-200 bg-surface-100 object-contain"
          />
          <div class="text-xs text-fg-500">
            <div class="font-medium text-fg">Avatar workflow</div>
            <div>
              {{ croppedMeta || "Click Apply to preview result and sync with TactAvatarDialog" }}
            </div>
          </div>
        </div>
        <tact-button
          size="xs"
          variant="outline"
          @click="avatarDialogOpen = true"
        >
          Open avatar dialog
        </tact-button>
      </div>

      <tact-avatar-dialog
        v-model="avatarDialogOpen"
        user-name="Alex Mercer"
        user-role="Design Systems"
        :avatar-url="activeAvatarUrl"
        :labels="avatarLabels"
        @upload="handleAvatarUpload"
        @remove="handleRemoveAvatar"
      />

      <tact-dialog
        v-model="cropDialogOpen"
        max-width="max-w-lg"
        custom-class="p-4"
      >
        <tact-image-cropper
          :src="pendingAvatarFile"
          shape="circle"
          clip-circle
          aspect-ratio="1:1"
          :aspect-presets="['1:1']"
          :output-width="256"
          :output-height="256"
          @confirm="handleAvatarCropConfirm"
          @cancel="handleAvatarCropCancel"
        />
      </tact-dialog>
    </template>

    <template v-else-if="props.name === 'TactVideoPlayer'">
      <tact-video-player v-bind="videoBindings" />
    </template>

    <template v-else-if="props.name === 'TactAudioWaveform'">
      <tact-audio-waveform v-bind="audioBindings" />
    </template>
  </div>
</template>
