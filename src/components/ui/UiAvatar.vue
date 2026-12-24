<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { AvatarFallback, AvatarImage, AvatarRoot } from "reka-ui"
import { useFileDialog } from "@vueuse/core"
import { Camera, Eye, Loader2, UserRound } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import type { UiAvatarActionMode } from "../../types"
import SkeletonLine from "../skeleton/SkeletonLine.vue"
import UiIcon from "./UiIcon.vue"

const props = withDefaults(
  defineProps<{
    src?: string | null
    alt?: string
    compact?: boolean
    isUploading?: boolean
    actionMode?: UiAvatarActionMode
    sizeClass?: string
    hoverIconSize?: number
    changeLabel?: string
    viewLabel?: string
  }>(),
  {
    src: null,
    alt: "User avatar",
    compact: false,
    isUploading: false,
    actionMode: "upload",
    sizeClass: "size-30",
    hoverIconSize: 32,
    changeLabel: undefined,
    viewLabel: undefined
  }
)

const emit = defineEmits<{
  (e: "upload", file: File): void
  (e: "click", event: MouseEvent): void
}>()

const { messages } = useUiKitConfig()
const { open, onChange } = useFileDialog({
  accept: "image/*",
  multiple: false,
  reset: true
})

const isImageLoaded = ref(false)
const imageLoadError = ref(false)

const hoverIcon = computed(() => (props.actionMode === "click" && props.src ? Eye : Camera))

const resolvedChangeLabel = computed(() => props.changeLabel ?? messages.value.avatar.change)

const resolvedCompactLabel = computed(() =>
  props.actionMode === "click"
    ? (props.viewLabel ?? messages.value.avatar.view)
    : resolvedChangeLabel.value
)

const handleImageLoad = () => {
  isImageLoaded.value = true
  imageLoadError.value = false
}

const handleImageError = () => {
  imageLoadError.value = true
  isImageLoaded.value = true
}

const handleOpen = (event: MouseEvent) => {
  if (props.actionMode === "click") {
    emit("click", event)
    return
  }
  open()
}

onChange((files) => {
  const file = files?.item(0)
  if (!file || !file.type.startsWith("image/")) return

  imageLoadError.value = false
  isImageLoaded.value = false
  emit("upload", file)
})

watch(
  () => props.src,
  () => {
    imageLoadError.value = false
    isImageLoaded.value = false
  }
)
</script>

<template>
  <div>
    <button
      v-if="!props.compact"
      type="button"
      class="group bg-primary-100 ring-border-200 focus-visible:ring-primary relative shrink-0 cursor-pointer overflow-hidden rounded-full ring-1 transition-opacity outline-none focus-visible:ring-2"
      :class="props.sizeClass"
      :aria-label="resolvedChangeLabel"
      :title="resolvedChangeLabel"
      @click="handleOpen"
    >
      <avatar-root class="block size-full rounded-full">
        <skeleton-line
          v-if="props.src && !isImageLoaded && !props.isUploading && !imageLoadError"
          class="absolute inset-0 rounded-full"
        />

        <div
          v-if="props.isUploading"
          class="bg-surface/90 absolute inset-0 z-20 flex items-center justify-center rounded-full"
        >
          <ui-icon
            class="text-primary animate-spin"
            :icon="Loader2"
            :size="28"
          />
        </div>

        <avatar-image
          v-if="props.src && !imageLoadError"
          class="size-full object-cover"
          :src="props.src"
          :alt="props.alt"
          @load="handleImageLoad"
          @error="handleImageError"
        />

        <avatar-fallback
          class="bg-primary-100 text-primary flex size-full items-center justify-center"
        >
          <slot name="fallback">
            <user-round
              class="size-14"
              :stroke-width="1.6"
            />
          </slot>
        </avatar-fallback>
      </avatar-root>

      <span
        class="bg-primary/70 absolute inset-0 z-10 flex items-center justify-center rounded-full opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        <ui-icon
          class="text-white"
          :icon="hoverIcon"
          :size="props.hoverIconSize"
          :stroke-width="2"
        />
      </span>
    </button>

    <button
      v-else
      type="button"
      class="group bg-primary focus-visible:ring-primary relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full text-xs font-bold text-white transition-colors outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-offset-2"
      :aria-label="resolvedCompactLabel"
      :title="resolvedCompactLabel"
      @click="handleOpen"
    >
      <avatar-root class="flex size-full items-center justify-center">
        <div
          v-if="props.isUploading"
          class="bg-primary/90 absolute inset-0 z-20 flex items-center justify-center rounded-full"
        >
          <ui-icon
            class="animate-spin text-white"
            :icon="Loader2"
            :size="14"
          />
        </div>

        <avatar-image
          v-if="props.src && !imageLoadError"
          class="size-full object-cover"
          :src="props.src"
          :alt="props.alt"
          @load="handleImageLoad"
          @error="handleImageError"
        />

        <avatar-fallback class="flex size-full items-center justify-center">
          <slot name="fallback" />
        </avatar-fallback>
      </avatar-root>

      <span
        class="bg-primary/70 absolute inset-0 z-10 flex items-center justify-center rounded-full opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        <ui-icon
          class="text-white"
          :icon="hoverIcon"
          :size="14"
          :stroke-width="2"
        />
      </span>
    </button>
  </div>
</template>
