<script setup lang="ts">
import { type Component, computed, watch } from "vue"
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle
} from "reka-ui"
import { Check, X } from "@lucide/vue"
import { useDocumentScrollLock } from "../../../composables/useDocumentScrollLock"
import { useDrawerSwipeClose } from "../../../composables/useDrawerSwipeClose"
import { useModalLayer } from "../../../composables/useModalLayer"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { useUiParts } from "../../../composables/useUiParts"
import { cn } from "../../../lib/cn"
import { hasOpenPopup } from "../../../lib/openPopup"
import { isToastInteraction } from "../../../lib/toastRegion"
import type { UiParts } from "../../../types"
import TactIcon from "../../ui/TactIcon.vue"

defineOptions({ inheritAttrs: false })

export interface ActionSheetItem {
  value: string
  label: string
  icon?: Component
  badge?: number | string
  active?: boolean
  danger?: boolean
  disabled?: boolean
}

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"ActionSheet">
    title?: string
    description?: string
    items?: readonly ActionSheetItem[]
    locked?: boolean
    showClose?: boolean
    maxWidth?: string
    contentClass?: string
  }>(),
  {
    ui: undefined,
    title: undefined,
    description: undefined,
    items: undefined,
    locked: false,
    showClose: false,
    maxWidth: "max-w-md",
    contentClass: undefined
  }
)

const open = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  select: [value: string]
}>()

const { messages } = useUiKitConfig()
const part = useUiParts("ActionSheet", props)

useDocumentScrollLock(open)
const layerStyle = useModalLayer(open)

const {
  isSwiping: isDragging,
  cardStyle: dragStyle,
  resetSwipeState,
  handleSwipeStart: handleDragStart
} = useDrawerSwipeClose({
  isMobile: computed(() => !props.locked),
  fullScreen: computed(() => false),
  closeConfirm: computed(() => false),
  onRequestCloseConfirm: () => {},
  onCloseConfirmed: () => {
    open.value = false
  }
})

watch(open, (isOpen) => {
  if (isOpen) resetSwipeState()
})

const handleOpenChange = (next: boolean) => {
  if (!next && props.locked) return
  open.value = next
}

const handleClose = () => {
  if (props.locked) return
  open.value = false
}

const handleSelect = (item: ActionSheetItem) => {
  if (item.disabled || props.locked) return
  open.value = false
  emit("select", item.value)
}

const handleInteractOutside = (event: Event) => {
  if (
    hasOpenPopup() ||
    isToastInteraction(event) ||
    document.documentElement.classList.contains("ui-theme-transitioning")
  )
    event.preventDefault()
}
</script>

<template>
  <dialog-root
    :open="open"
    @update:open="handleOpenChange"
  >
    <dialog-portal>
      <dialog-overlay
        :class="
          part(
            'overlay',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 fixed inset-0 z-[max(var(--ui-z-drawer),var(--ui-z-layer,0))] bg-black/50 backdrop-blur-[2px] data-[state=open]:duration-(--ui-dur) data-[state=closed]:duration-(--ui-dur-fast)'
          )
        "
        :style="layerStyle"
      />
      <dialog-content
        v-bind="$attrs"
        data-ui-modal
        :class="
          cn(
            'border-border-200 bg-surface text-fg shadow-4 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-bottom-full data-[state=closed]:slide-out-to-bottom-full fixed inset-x-0 bottom-0 z-[max(var(--ui-z-drawer),var(--ui-z-layer,0))] mx-auto flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-(--ui-dialog-radius) border-t outline-none data-[state=open]:duration-(--ui-dur) data-[state=closed]:duration-(--ui-dur-fast)',
            props.maxWidth,
            isDragging && 'animate-none touch-none transition-none select-none',
            part('panel'),
            props.contentClass
          )
        "
        :style="[layerStyle, dragStyle]"
        @interact-outside="handleInteractOutside"
      >
        <div
          :class="
            part(
              'header',
              'bg-surface shrink-0 touch-none px-4 pt-2.5 pb-1 select-none',
              !props.locked && 'cursor-grab active:cursor-grabbing'
            )
          "
          @pointerdown="handleDragStart"
        >
          <div class="bg-border-400/50 mx-auto mb-3 h-1 w-10 rounded-(--ui-radius-xs)" />
          <slot name="header">
            <div
              v-if="props.title || props.showClose"
              class="flex items-center justify-between gap-3 px-1 pb-2"
            >
              <dialog-title
                v-if="props.title"
                class="text-fg min-w-0 flex-1 truncate text-sm font-semibold"
              >
                {{ props.title }}
              </dialog-title>
              <dialog-title
                v-else
                class="sr-only"
              >
                {{ messages.common.actions }}
              </dialog-title>
              <button
                v-if="props.showClose"
                type="button"
                class="bg-surface-100 text-fg-500 hover:bg-surface-200 hover:text-fg focus-visible:ring-primary grid h-(--ui-control-h-sm) w-(--ui-control-h-sm) shrink-0 cursor-pointer place-items-center rounded-(--ui-radius-xs) transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                :aria-label="messages.common.close"
                :disabled="props.locked"
                @click="handleClose"
              >
                <tact-icon
                  :icon="X"
                  :size="16"
                />
              </button>
            </div>
            <dialog-title
              v-else
              class="sr-only"
            >
              {{ messages.common.actions }}
            </dialog-title>
          </slot>
          <dialog-description class="sr-only">
            {{ props.description ?? props.title ?? messages.common.select }}
          </dialog-description>
        </div>

        <div
          :class="
            part(
              'body',
              'min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]'
            )
          "
        >
          <slot>
            <div
              v-if="props.items?.length"
              class="space-y-1"
            >
              <button
                v-for="item in props.items"
                :key="item.value"
                type="button"
                :disabled="item.disabled || props.locked"
                :class="
                  cn(
                    'flex min-h-(--ui-control-h-lg) w-full cursor-pointer items-center justify-between gap-3 rounded-(--ui-radius-md) px-3 py-2.5 text-start text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                    item.danger
                      ? 'text-danger-ink hover:bg-danger-light'
                      : item.active
                        ? 'bg-surface-200 text-fg'
                        : 'text-fg-700 hover:bg-surface-hover active:bg-surface-hover',
                    part('item')
                  )
                "
                @click="() => handleSelect(item)"
              >
                <span class="flex min-w-0 items-center gap-3">
                  <tact-icon
                    v-if="item.icon"
                    :icon="item.icon"
                    :size="18"
                    :class="item.active ? 'text-primary' : 'text-fg-500'"
                  />
                  <span class="truncate">{{ item.label }}</span>
                </span>

                <span class="flex shrink-0 items-center gap-2.5">
                  <span
                    v-if="item.badge !== undefined && item.badge !== '' && item.badge !== 0"
                    class="text-danger-ink font-mono text-xs tabular-nums"
                  >
                    {{ item.badge }}
                  </span>
                  <tact-icon
                    v-if="item.active"
                    :icon="Check"
                    :size="16"
                    class="text-primary"
                  />
                </span>
              </button>
            </div>
          </slot>
        </div>
      </dialog-content>
    </dialog-portal>
  </dialog-root>
</template>
