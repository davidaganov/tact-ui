<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot } from "reka-ui"
import { useMediaQuery } from "@vueuse/core"
import { useDocumentScrollLock } from "../../../composables/useDocumentScrollLock"
import { useDrawerSwipeClose } from "../../../composables/useDrawerSwipeClose"
import { useModalLayer } from "../../../composables/useModalLayer"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { useUiParts } from "../../../composables/useUiParts"
import { hasOpenPopup } from "../../../lib/openPopup"
import { isToastInteraction } from "../../../lib/toastRegion"
import type { UiParts } from "../../../types"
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
    ui?: UiParts<"Drawer">
    title?: string
    description?: string
    showBack?: boolean
    closeConfirm?: boolean
    closeConfirmText?: string
    mobileHeight?: "half" | "tall"
    fullScreen?: boolean
    variant?: "floating" | "flush"
    backdrop?: "dim" | "blur"
    size?: keyof typeof DRAWER_SIZE_MAP
    maxWidth?: string
  }>(),
  {
    ui: undefined,
    variant: undefined,
    backdrop: undefined,
    title: "",
    description: undefined,
    showBack: false,
    closeConfirm: false,
    closeConfirmText: "",
    mobileHeight: undefined,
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

const { messages, components } = useUiKitConfig()
const part = useUiParts("Drawer", props)
const variant = computed(() => props.variant ?? components.value.Drawer?.variant ?? "floating")
const backdrop = computed(() => props.backdrop ?? components.value.Drawer?.backdrop ?? "dim")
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
  if (
    hasOpenPopup() ||
    isToastInteraction(event) ||
    document.documentElement.classList.contains("ui-theme-transitioning")
  )
    event.preventDefault()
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
        :class="
          part(
            'overlay',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 fill-mode-both fixed inset-0 z-[max(var(--ui-z-drawer),var(--ui-z-layer,0))] data-[state=closed]:duration-(--ui-dur-fast) data-[state=closed]:ease-in-out data-[state=open]:duration-(--ui-dur) data-[state=open]:ease-in-out',
            backdrop === 'blur' ? 'bg-black/60 backdrop-blur-sm' : 'bg-black/40'
          )
        "
        :style="layerStyle"
      />

      <dialog-content
        as-child
        @interact-outside="handleInteractOutside"
      >
        <div
          ref="dialogContentRef"
          data-ui-drawer
          data-ui-modal
          v-bind="contentAttrs($attrs)"
          class="bg-surface shadow-4 sm:border-border-200 data-[state=open]:animate-in data-[state=closed]:animate-out fill-mode-both fixed z-[max(var(--ui-z-drawer),var(--ui-z-layer,0))] flex max-w-full flex-col overflow-x-hidden outline-none data-[state=closed]:duration-(--ui-dur-fast) data-[state=closed]:ease-in-out data-[state=open]:duration-(--ui-dur) data-[state=open]:ease-in-out"
          :class="[
            DRAWER_SIZE_MAP[props.size],
            props.maxWidth,
            props.fullScreen
              ? 'max-sm:inset-0 max-sm:h-full max-sm:max-h-none max-sm:w-full max-sm:rounded-none'
              : 'max-sm:border-border-200 max-sm:inset-x-0 max-sm:bottom-0 max-sm:mx-auto max-sm:max-h-[90dvh] max-sm:w-full max-sm:max-w-md max-sm:rounded-t-(--ui-dialog-radius) max-sm:border-t',
            variant === 'flush'
              ? 'sm:inset-y-0 sm:right-0 sm:h-full sm:border-l sm:data-[state=open]:slide-in-from-right-full sm:data-[state=closed]:slide-out-to-right-full'
              : [
                  'sm:inset-y-3 sm:right-3 sm:h-[calc(100%-1.5rem)] sm:rounded-(--ui-dialog-radius) sm:border',
                  DESKTOP_SLIDE_CLASS
                ],
            mobileSlideClass,
            part('panel'),
            !props.fullScreen && props.mobileHeight === 'half' && 'max-sm:h-[50dvh]',
            !props.fullScreen && props.mobileHeight === 'tall' && 'max-sm:h-[80dvh]',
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
              part(
                'body',
                props.fullScreen
                  ? 'px-4 pt-4 max-sm:pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-5 sm:pb-8'
                  : 'px-4 pt-4 max-sm:pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-5 sm:pb-8'
              )
            "
          >
            <div class="flex min-w-0 flex-1 flex-col">
              <slot />
            </div>
          </div>

          <div
            v-if="$slots.footer"
            :class="
              part(
                'footer',
                'border-border-200 border-t px-6 py-4 max-sm:pb-[max(1rem,env(safe-area-inset-bottom))]'
              )
            "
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
