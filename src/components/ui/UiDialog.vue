<script setup lang="ts">
import { normalizeClass, ref, useAttrs } from "vue"
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot } from "reka-ui"
import { useDocumentScrollLock } from "../../composables/useDocumentScrollLock"
import { cn } from "../../lib/cn"

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    maxWidth?: string
    zIndex?: string
    customClass?: string
    preventOpenAutoFocus?: boolean
    persistent?: boolean
    testId?: string
  }>(),
  {
    maxWidth: "max-w-md",
    zIndex: "z-[60]",
    customClass: "",
    preventOpenAutoFocus: false,
    persistent: false,
    testId: undefined
  }
)

const open = defineModel<boolean>({ default: false })

useDocumentScrollLock(open)

const attrs = useAttrs()
const contentElRef = ref<HTMLElement | null>(null)

const getContentAttrs = () => {
  const { class: contentClass, ...contentAttrs } = attrs
  return {
    "aria-describedby": undefined,
    ...contentAttrs,
    "data-testid": props.testId ?? contentAttrs["data-testid"],
    class: cn(
      "bg-surface shadow-4 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 fixed top-1/2 left-1/2 max-h-[90vh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl p-6 outline-none data-[state=closed]:duration-200 data-[state=open]:duration-300",
      props.maxWidth,
      props.zIndex,
      props.customClass,
      normalizeClass(contentClass)
    )
  }
}

const handleDismiss = (event: Event) => {
  if (props.persistent) event.preventDefault()
}

const handleOpenAutoFocus = (event: Event) => {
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
          cn(
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 fixed inset-0 bg-black/40 data-[state=closed]:duration-200 data-[state=open]:duration-300',
            props.zIndex
          )
        "
      />

      <dialog-content
        as-child
        @open-auto-focus="handleOpenAutoFocus"
        @escape-key-down="handleDismiss"
        @interact-outside="handleDismiss"
      >
        <div
          ref="contentElRef"
          tabindex="-1"
          v-bind="getContentAttrs()"
        >
          <slot />
        </div>
      </dialog-content>
    </dialog-portal>
  </dialog-root>
</template>
