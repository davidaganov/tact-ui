<script setup lang="ts">
import {
  defineComponent,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  ref,
  type StyleValue,
  useAttrs
} from "vue"
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  injectDialogRootContext,
  VisuallyHidden
} from "reka-ui"
import { useDocumentScrollLock } from "../../composables/useDocumentScrollLock"
import { useModalLayer } from "../../composables/useModalLayer"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import { hasOpenPopup } from "../../lib/openPopup"
import { isToastInteraction } from "../../lib/toastRegion"
import type { UiParts } from "../../types"
import TactScrollBlock from "./TactScrollBlock.vue"

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Dialog">
    maxWidth?: string
    backdrop?: "dim" | "blur"
    zIndex?: string
    customClass?: string
    preventOpenAutoFocus?: boolean
    critical?: boolean
    persistent?: boolean
    srTitle?: string
    srDescription?: string
    testId?: string
  }>(),
  {
    ui: undefined,
    maxWidth: undefined,
    backdrop: undefined,
    zIndex: "z-[max(var(--ui-z-modal),var(--ui-z-layer,0))]",
    customClass: "",
    preventOpenAutoFocus: false,
    persistent: false,
    srTitle: undefined,
    srDescription: undefined,
    testId: undefined
  }
)
const part = useUiParts("Dialog", props)

const open = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  /** The dialog is about to focus its first control. Call `preventDefault()` to focus another one. */
  openAutoFocus: [event: Event]
}>()

useDocumentScrollLock(open)
const layerStyle = useModalLayer(open)

const { components } = useUiKitConfig()
const attrs = useAttrs()
const contentElRef = ref<HTMLElement | null>(null)
const describedBy = ref<string>()

// Reka UI refers to a description even when the dialog has none and then warns about it.
// The dialog is linked to a `DialogDescription` only if the slot has rendered one.
const DescriptionLink = defineComponent({
  setup() {
    const { descriptionId } = injectDialogRootContext()
    onMounted(() => {
      describedBy.value = document.getElementById(descriptionId) ? descriptionId : undefined
    })
    onBeforeUnmount(() => {
      describedBy.value = undefined
    })
    return () => null
  }
})

const getContentAttrs = () => {
  const { class: contentClass, ...contentAttrs } = attrs
  return {
    "data-ui-panel": "dialog",
    "data-ui-modal": "",
    "aria-describedby": describedBy.value,
    ...contentAttrs,
    ...(props.critical && { role: "alertdialog" }),
    "data-testid": props.testId ?? contentAttrs["data-testid"],
    style: [contentAttrs.style as StyleValue, layerStyle.value],
    class: part(
      "content",
      "bg-(--ui-dialog-bg) shadow-(--ui-dialog-shadow) data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 fixed top-1/2 left-1/2 flex max-h-[90vh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-(--ui-dialog-radius) p-0 outline-none data-[state=closed]:duration-(--ui-dur-fast) data-[state=open]:duration-(--ui-dur)",
      props.maxWidth ?? components.value.Dialog?.maxWidth ?? "max-w-md",
      props.zIndex,
      normalizeClass(contentClass)
    )
  }
}

const handleDismiss = (event: Event) => {
  if (props.persistent) event.preventDefault()
}

const handleInteractOutside = (event: Event) => {
  if (
    props.critical ||
    props.persistent ||
    hasOpenPopup() ||
    isToastInteraction(event) ||
    document.documentElement.classList.contains("ui-theme-transitioning")
  )
    event.preventDefault()
}

const handleOpenAutoFocus = (event: Event) => {
  emit("openAutoFocus", event)
  if (event.defaultPrevented) return
  if (props.critical) {
    event.preventDefault()
    const panel = contentElRef.value
    const cancel = panel?.querySelector<HTMLElement>("[data-ui-cancel]:not(:disabled)")
    ;(cancel ?? panel)?.focus()
    return
  }
  if (!props.preventOpenAutoFocus) return
  event.preventDefault()
  contentElRef.value?.focus()
}
</script>

<template>
  <dialog-root v-model:open="open">
    <dialog-portal>
      <dialog-overlay
        :class="
          part(
            'overlay',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 fixed inset-0 bg-black/40 data-[state=closed]:duration-(--ui-dur-fast) data-[state=open]:duration-(--ui-dur)',
            (props.backdrop ?? components.Dialog?.backdrop) === 'blur' && 'backdrop-blur-sm',
            props.zIndex
          )
        "
        :style="layerStyle"
      />

      <dialog-content
        as-child
        @open-auto-focus="handleOpenAutoFocus"
        @escape-key-down="handleDismiss"
        @interact-outside="handleInteractOutside"
      >
        <div
          ref="contentElRef"
          tabindex="-1"
          v-bind="getContentAttrs()"
        >
          <tact-scroll-block
            class="min-h-0 flex-1"
            type="hover"
          >
            <div :class="cn('p-6', props.customClass)">
              <description-link />
              <visually-hidden v-if="props.srTitle || props.srDescription">
                <dialog-title v-if="props.srTitle">{{ props.srTitle }}</dialog-title>
                <dialog-description v-if="props.srDescription">
                  {{ props.srDescription }}
                </dialog-description>
              </visually-hidden>
              <slot />
            </div>
          </tact-scroll-block>
        </div>
      </dialog-content>
    </dialog-portal>
  </dialog-root>
</template>
