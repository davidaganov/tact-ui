<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot } from "reka-ui"
import { useMediaQuery } from "@vueuse/core"
import { useDocumentScrollLock } from "../../../composables/useDocumentScrollLock"
import { useDrawerSwipeClose } from "../../../composables/useDrawerSwipeClose"
import { useModalLayer } from "../../../composables/useModalLayer"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { hasOpenPopup } from "../../../lib/openPopup"
import { isToastInteraction } from "../../../lib/toastRegion"
import TactConfirmDialog from "../dialog/TactConfirmDialog.vue"
import TactDrawerHeader from "./TactDrawerHeader.vue"

defineOptions({
  inheritAttrs: false
})

const DRAWER_SIZE_MAP = {
  sm: "sm:w-96 md:w-105 lg:max-w-md",
  md: "sm:w-10/12 md:w-1/2 md:min-w-145 lg:max-w-3xl",
  lg: "sm:w-11/12 md:w-2/3 md:min-w-165 lg:max-w-4xl",
  xl: "sm:w-11/12 md:w-3/4 lg:max-w-5xl"
} as const

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    showBack?: boolean
    closeConfirm?: boolean
    closeConfirmText?: string
    fullScreen?: boolean
    size?: keyof typeof DRAWER_SIZE_MAP
    maxWidth?: string
  }>(),
  {
    title: "",
    description: undefined,
    showBack: false,
    closeConfirm: false,
    closeConfirmText: "",
    fullScreen: false,
    size: "md",
    maxWidth: undefined
  }
)

const open = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  (e: "close"): void
  (e: "back"): void
}>()

const { messages } = useUiKitConfig()
const isMobile = useMediaQuery("(max-width: 639px)")

useDocumentScrollLock(open)
const layerStyle = useModalLayer(open)

const showConfirmDialog = ref(false)
const dialogContentRef = ref<HTMLElement | null>(null)

const releaseDrawerFocus = () => {
  if (typeof document === "undefined") return
  const active = document.activeElement

  if (active instanceof HTMLElement && dialogContentRef.value?.contains(active)) {
    active.blur()
  }
}

const closeDrawer = () => {
  releaseDrawerFocus()
  open.value = false
}

const { isSwiping, cardStyle, resetSwipeState, handleSwipeStart } = useDrawerSwipeClose({
  isMobile,
  fullScreen: computed(() => props.fullScreen),
  closeConfirm: computed(() => props.closeConfirm),
  onRequestCloseConfirm: () => {
    releaseDrawerFocus()
    showConfirmDialog.value = true
  },
  onCloseConfirmed: closeDrawer
})

const closeConfirmText = computed(
  () => props.closeConfirmText || messages.value.common.closeConfirmText
)

// From `sm` up the panel stands `right-3` away from the edge, so it has to travel that far as well
const DESKTOP_SLIDE_CLASS =
  "sm:data-[state=open]:slide-in-from-right-[calc(100%+--spacing(3))] sm:data-[state=closed]:slide-out-to-right-[calc(100%+--spacing(3))]"

const mobileSlideClass = computed(() =>
  props.fullScreen
    ? "max-sm:data-[state=open]:slide-in-from-right-full max-sm:data-[state=closed]:slide-out-to-right-full"
    : "max-sm:data-[state=open]:slide-in-from-bottom-full max-sm:data-[state=closed]:slide-out-to-bottom-full"
)

const requestClose = () => {
  if (props.closeConfirm) {
    releaseDrawerFocus()
    showConfirmDialog.value = true
    return
  }

  closeDrawer()
}

// Escape and outside clicks arrive here. The parent changes the model directly, so it can always
// close the drawer, for example after saving, without the "unsaved changes" question.
const handleOpenUpdate = (value: boolean) => {
  if (value) open.value = true
  else requestClose()
}

const onConfirmClose = () => {
  showConfirmDialog.value = false
  closeDrawer()
}

const onCancelClose = () => {
  showConfirmDialog.value = false
}

const handleConfirmDialogUpdate = (value: boolean) => {
  if (!value) onCancelClose()
}

const handleBack = () => {
  emit("back")
}

// Without a description Reka UI would refer to an element that does not exist
const contentAttrs = (attrs: Record<string, unknown>) =>
  props.description ? attrs : { "aria-describedby": undefined, ...attrs }

const handleInteractOutside = (event: Event) => {
  if (hasOpenPopup() || isToastInteraction(event)) event.preventDefault()
}

watch(open, (isOpen) => {
  if (isOpen) {
    resetSwipeState()
    return
  }

  showConfirmDialog.value = false
  emit("close")
})
</script>

<template>
  <dialog-root
    :open="open"
    @update:open="handleOpenUpdate"
  >
    <dialog-portal>
      <dialog-overlay
        class="data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 fill-mode-both fixed inset-0 z-[max(var(--ui-z-drawer),var(--ui-z-layer,0))] bg-black/40 data-[state=closed]:duration-300 data-[state=closed]:ease-in-out data-[state=open]:duration-300 data-[state=open]:ease-in-out"
        :style="layerStyle"
      />

      <dialog-content
        as-child
        @interact-outside="handleInteractOutside"
      >
        <div
          ref="dialogContentRef"
          data-ui-modal
          v-bind="contentAttrs($attrs)"
          class="bg-surface shadow-4 sm:border-border-200 data-[state=open]:animate-in data-[state=closed]:animate-out fill-mode-both fixed z-[max(var(--ui-z-drawer),var(--ui-z-layer,0))] flex max-w-full flex-col overflow-x-hidden outline-none data-[state=closed]:duration-300 data-[state=closed]:ease-in-out data-[state=open]:duration-300 data-[state=open]:ease-in-out sm:inset-y-3 sm:right-3 sm:h-[calc(100%-1.5rem)] sm:rounded-(--ui-dialog-radius) sm:border"
          :class="[
            DRAWER_SIZE_MAP[props.size],
            props.maxWidth,
            props.fullScreen
              ? 'max-sm:inset-0 max-sm:h-full max-sm:max-h-none max-sm:w-full max-sm:rounded-none'
              : 'max-sm:inset-x-0 max-sm:bottom-0 max-sm:max-h-[90vh] max-sm:touch-pan-y max-sm:rounded-t-2xl',
            DESKTOP_SLIDE_CLASS,
            mobileSlideClass,
            { 'animate-none touch-none transition-none': isSwiping }
          ]"
          :style="[cardStyle, layerStyle]"
        >
          <tact-drawer-header
            :title="props.title"
            :description="props.description"
            :show-back="props.showBack"
            :full-screen="props.fullScreen"
            :is-mobile="isMobile"
            @back="handleBack"
            @request-close="requestClose"
            @swipe-start="handleSwipeStart"
          >
            <template
              v-if="$slots['header-actions']"
              #actions
            >
              <slot name="header-actions" />
            </template>
          </tact-drawer-header>

          <div
            data-drawer-scrollable
            class="flex min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain has-[.drawer-actions--fixed]:pb-0!"
            :class="
              props.fullScreen
                ? 'px-4 pt-4 max-sm:pb-0 sm:px-6 sm:pt-5 sm:pb-8'
                : 'px-6 pt-5 max-sm:pb-0 sm:pb-8'
            "
          >
            <div class="flex min-w-0 flex-1 flex-col">
              <slot />
            </div>
          </div>

          <div
            v-if="$slots.footer"
            class="border-border-200 border-t px-6 py-4"
          >
            <slot name="footer" />
          </div>
        </div>
      </dialog-content>
    </dialog-portal>
  </dialog-root>

  <tact-confirm-dialog
    v-model="showConfirmDialog"
    :title="messages.common.closeConfirmTitle"
    :subtitle="closeConfirmText"
    :confirm-text="messages.common.close"
    @confirm="onConfirmClose"
    @update:model-value="handleConfirmDialogUpdate"
  />
</template>
