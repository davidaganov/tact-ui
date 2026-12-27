<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { AvatarFallback, AvatarImage, AvatarRoot } from "reka-ui"
import { useFileDialog } from "@vueuse/core"
import { Camera, Eye, Loader2, UserRound } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"
import type { UiAvatarActionMode } from "../../types"
import TactSkeletonLine from "../skeleton/TactSkeletonLine.vue"
import TactIcon from "./TactIcon.vue"

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Avatar">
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
    ui: undefined,
    src: null,
    alt: undefined,
    compact: false,
    isUploading: false,
    actionMode: "upload",
    sizeClass: "size-30",
    hoverIconSize: 32,
    changeLabel: undefined,
    viewLabel: undefined
  }
)
const part = useUiParts("Avatar", props)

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

const isInteractive = computed(() => props.actionMode !== "none")
const hoverIcon = computed(() => (props.actionMode === "click" && props.src ? Eye : Camera))

const actionLabel = computed(() =>
  props.actionMode === "click"
    ? (props.viewLabel ?? messages.value.avatar.view)
    : (props.changeLabel ?? messages.value.avatar.change)
)

// Not the native `load` event: a server-rendered image may finish loading before hydration
const handleLoadingStatus = (status: "idle" | "loading" | "loaded" | "error") => {
  isImageLoaded.value = status === "loaded"
  imageLoadError.value = status === "error"
}

const handleOpen = (event: MouseEvent) => {
  if (!isInteractive.value) return
  if (props.actionMode === "click") {
    emit("click", event)
    return
  }
  open()
}

onChange((files) => {
  const file = files?.item(0)
  if (!file || !file.type.startsWith("image/")) return

  // The current image stays until `src` changes: the upload may fail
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
    <component
      :is="isInteractive ? 'button' : 'div'"
      v-if="!props.compact"
      :type="isInteractive ? 'button' : undefined"
      class="group bg-primary-100 ring-border-200 relative shrink-0 overflow-hidden rounded-(--ui-avatar-radius) ring-1 transition-opacity outline-none"
      :class="[
        part('root', props.sizeClass),
        isInteractive && 'focus-visible:ring-primary cursor-pointer focus-visible:ring-2'
      ]"
      :aria-label="isInteractive ? actionLabel : undefined"
      :title="isInteractive ? actionLabel : undefined"
      @click="isInteractive ? handleOpen($event) : undefined"
    >
      <avatar-root class="block size-full rounded-(--ui-avatar-radius)">
        <tact-skeleton-line
          v-if="props.src && !isImageLoaded && !props.isUploading && !imageLoadError"
          class="absolute inset-0 rounded-(--ui-avatar-radius)"
        />

        <div
          v-if="props.isUploading"
          class="bg-surface/90 absolute inset-0 z-20 flex items-center justify-center rounded-(--ui-avatar-radius)"
        >
          <tact-icon
            class="text-primary animate-spin"
            :icon="Loader2"
            :size="28"
          />
        </div>

        <avatar-image
          v-if="props.src && !imageLoadError"
          :class="part('image', 'size-full object-cover')"
          :src="props.src"
          :alt="props.alt ?? messages.avatar.alt"
          @loading-status-change="handleLoadingStatus"
        />

        <avatar-fallback
          aria-hidden="true"
          :class="
            part(
              'fallback',
              'bg-primary-100 text-primary flex size-full items-center justify-center'
            )
          "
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
        v-if="isInteractive"
        aria-hidden="true"
        class="bg-primary absolute inset-0 z-10 flex items-center justify-center rounded-(--ui-avatar-radius) opacity-0 transition-opacity duration-fast group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        <tact-icon
          class="text-(--ui-primary-on)"
          :icon="hoverIcon"
          :size="props.hoverIconSize"
          :stroke-width="2"
        />
      </span>
    </component>

    <component
      :is="isInteractive ? 'button' : 'div'"
      v-else
      :type="isInteractive ? 'button' : undefined"
      class="group bg-primary relative flex size-(--ui-control-h-sm) shrink-0 items-center justify-center overflow-hidden rounded-(--ui-avatar-radius) text-xs font-bold text-(--ui-primary-on) transition-colors outline-none"
      :class="
        isInteractive &&
        'focus-visible:ring-primary cursor-pointer hover:opacity-90 focus-visible:ring-2 focus-visible:ring-offset-2'
      "
      :aria-label="isInteractive ? actionLabel : undefined"
      :title="isInteractive ? actionLabel : undefined"
      @click="isInteractive ? handleOpen($event) : undefined"
    >
      <avatar-root class="flex size-full items-center justify-center">
        <div
          v-if="props.isUploading"
          class="bg-primary absolute inset-0 z-20 flex items-center justify-center rounded-(--ui-avatar-radius)"
        >
          <tact-icon
            class="animate-spin text-(--ui-primary-on)"
            :icon="Loader2"
            :size="14"
          />
        </div>

        <avatar-image
          v-if="props.src && !imageLoadError"
          :class="part('image', 'size-full object-cover')"
          :src="props.src"
          :alt="props.alt ?? messages.avatar.alt"
          @loading-status-change="handleLoadingStatus"
        />

        <avatar-fallback
          aria-hidden="true"
          class="flex size-full items-center justify-center"
        >
          <slot name="fallback" />
        </avatar-fallback>
      </avatar-root>

      <span
        v-if="isInteractive"
        aria-hidden="true"
        class="bg-primary absolute inset-0 z-10 flex items-center justify-center rounded-(--ui-avatar-radius) opacity-0 transition-opacity duration-fast group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        <tact-icon
          class="text-(--ui-primary-on)"
          :icon="hoverIcon"
          :size="14"
          :stroke-width="2"
        />
      </span>
    </component>
  </div>
</template>
