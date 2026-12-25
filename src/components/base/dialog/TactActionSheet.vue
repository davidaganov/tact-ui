<script setup lang="ts">
import type { Component } from "vue"
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle
} from "reka-ui"
import { Check } from "@lucide/vue"
import { useDocumentScrollLock } from "../../../composables/useDocumentScrollLock"
import { useModalLayer } from "../../../composables/useModalLayer"
import { cn } from "../../../lib/cn"
import TactIcon from "../../ui/TactIcon.vue"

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
    title?: string
    description?: string
    items?: readonly ActionSheetItem[]
    contentClass?: string
  }>(),
  {
    title: undefined,
    description: undefined,
    items: undefined,
    contentClass: undefined
  }
)

const open = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  select: [value: string]
}>()

useDocumentScrollLock(open)
const layerStyle = useModalLayer(open)

const handleSelect = (item: ActionSheetItem) => {
  if (item.disabled) return
  open.value = false
  emit("select", item.value)
}
</script>

<template>
  <dialog-root v-model:open="open">
    <dialog-portal>
      <dialog-overlay
        class="data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 fixed inset-0 z-[max(var(--ui-z-drawer),var(--ui-z-layer,0))] bg-black/50 backdrop-blur-[2px]"
        :style="layerStyle"
      />
      <dialog-content
        data-ui-modal
        :class="
          cn(
            'border-border-200 bg-surface text-fg shadow-4 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-bottom-full data-[state=closed]:slide-out-to-bottom-full fixed inset-x-0 bottom-0 z-[max(var(--ui-z-drawer),var(--ui-z-layer,0))] max-h-[85vh] overflow-y-auto rounded-t-2xl border-t px-4 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] outline-none duration-200',
            props.contentClass
          )
        "
        :style="layerStyle"
      >
        <div class="bg-border-400/50 mx-auto mb-3 h-1 w-10 rounded-full" />
        <dialog-title
          v-if="props.title"
          class="text-fg-500 px-2 pb-2 text-xs font-medium"
        >
          {{ props.title }}
        </dialog-title>
        <dialog-title
          v-else
          class="sr-only"
        >
          Menu
        </dialog-title>
        <dialog-description class="sr-only">
          {{ props.description ?? props.title ?? "Select an option" }}
        </dialog-description>

        <slot>
          <div
            v-if="props.items?.length"
            class="space-y-1"
          >
            <button
              v-for="item in props.items"
              :key="item.value"
              type="button"
              :disabled="item.disabled"
              class="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              :class="
                item.danger
                  ? 'text-danger-ink hover:bg-danger-light'
                  : item.active
                    ? 'bg-surface-200 text-fg'
                    : 'text-fg-700 hover:bg-surface-hover active:bg-surface-hover'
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
      </dialog-content>
    </dialog-portal>
  </dialog-root>
</template>
