<script setup lang="ts">
import { DialogClose, DialogDescription, DialogTitle } from "reka-ui"
import { X } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import TactButton from "../../ui/TactButton.vue"
import TactDialog from "../../ui/TactDialog.vue"
import TactIcon from "../../ui/TactIcon.vue"

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    maxWidth?: string
    backdrop?: "dim" | "blur"
    closable?: boolean
    persistent?: boolean
    preventOpenAutoFocus?: boolean
    testId?: string
  }>(),
  {
    title: undefined,
    description: undefined,
    maxWidth: undefined,
    backdrop: undefined,
    closable: true,
    persistent: false,
    preventOpenAutoFocus: false,
    testId: undefined
  }
)

const open = defineModel<boolean>({ default: false })

const { messages } = useUiKitConfig()
</script>

<template>
  <tact-dialog
    v-model="open"
    :max-width="props.maxWidth"
    :backdrop="props.backdrop"
    :persistent="props.persistent"
    :prevent-open-auto-focus="props.preventOpenAutoFocus"
    :sr-title="props.title ? undefined : messages.common.panel"
    :test-id="props.testId"
    custom-class="border-border-200 flex max-h-[90dvh] flex-col overflow-hidden border p-0 text-fg"
  >
    <div
      v-if="props.title || props.description || props.closable || $slots['header-actions']"
      class="border-border-200 flex items-start justify-between gap-3 border-b px-5 py-4"
    >
      <div class="min-w-0 space-y-1">
        <dialog-title
          v-if="props.title"
          class="text-h5 text-fg font-semibold tracking-tight"
        >
          {{ props.title }}
        </dialog-title>
        <dialog-description
          v-if="props.description"
          class="text-fg-500 text-xs"
        >
          {{ props.description }}
        </dialog-description>
      </div>

      <div class="flex shrink-0 items-center gap-1">
        <slot name="header-actions" />
        <dialog-close
          v-if="props.closable"
          as-child
        >
          <tact-button
            color="neutral"
            variant="ghost"
            size="sm"
            icon
            :aria-label="messages.common.close"
          >
            <tact-icon
              :icon="X"
              :size="16"
            />
          </tact-button>
        </dialog-close>
      </div>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto px-5 py-4">
      <slot />
    </div>

    <div
      v-if="$slots.footer"
      class="border-border-200 flex flex-wrap items-center justify-end gap-2 border-t px-5 py-3"
    >
      <slot name="footer" />
    </div>
  </tact-dialog>
</template>
