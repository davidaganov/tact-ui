<script setup lang="ts">
import { computed } from "vue"
import { DialogClose, DialogDescription, DialogTitle } from "reka-ui"
import { AlertTriangle, Loader2 } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import type { ButtonVariant } from "../../../types"
import TactButton from "../../ui/TactButton.vue"
import TactDialog from "../../ui/TactDialog.vue"
import TactIcon from "../../ui/TactIcon.vue"

const open = defineModel<boolean>({ default: false })

const props = withDefaults(
  defineProps<{
    critical?: boolean
    title: string
    subtitle?: string
    confirmText?: string
    cancelText?: string
    loading?: boolean
    autoClose?: boolean
    maxWidth?: string
    confirmColor?: "primary" | "danger"
    confirmVariant?: ButtonVariant
  }>(),
  {
    subtitle: undefined,
    confirmText: undefined,
    cancelText: undefined,
    loading: false,
    autoClose: true,
    maxWidth: "max-w-md",
    confirmColor: "danger",
    confirmVariant: "solid"
  }
)

const emit = defineEmits<{
  (e: "confirm"): void
}>()

const { messages } = useUiKitConfig()

const confirmLabel = computed(() => props.confirmText ?? messages.value.common.confirm)
const cancelLabel = computed(() => props.cancelText ?? messages.value.common.cancel)
const iconBadgeClass = computed(() =>
  props.confirmColor === "danger"
    ? "bg-danger-light text-danger-ink"
    : "bg-primary-50 text-primary-500"
)

const handleConfirm = () => {
  if (props.autoClose) open.value = false
  emit("confirm")
}
</script>

<template>
  <tact-dialog
    v-model="open"
    :critical="props.critical"
    :persistent="props.loading"
    :max-width="props.maxWidth"
  >
    <div class="flex flex-col items-center text-center">
      <div
        class="mb-4 flex size-12 items-center justify-center rounded-xl"
        :class="iconBadgeClass"
      >
        <tact-icon
          :icon="AlertTriangle"
          :size="24"
        />
      </div>

      <dialog-title class="text-h4 text-fg font-bold">
        {{ title }}
      </dialog-title>

      <dialog-description
        v-if="subtitle"
        class="text-body-sm text-fg-500 mt-3"
      >
        {{ subtitle }}
      </dialog-description>
      <dialog-description
        v-else
        class="sr-only"
      >
        {{ title }}
      </dialog-description>

      <div
        v-if="$slots.default"
        class="mt-4 w-full text-start"
      >
        <slot />
      </div>

      <div class="mt-6 flex w-full flex-col-reverse gap-2.5 sm:flex-row sm:justify-center">
        <dialog-close as-child>
          <tact-button
            data-ui-cancel
            variant="outline"
            size="md"
            class="w-full shrink-0 sm:w-auto sm:min-w-40"
            :disabled="props.loading"
          >
            {{ cancelLabel }}
          </tact-button>
        </dialog-close>

        <tact-button
          size="md"
          class="w-full shrink-0 sm:w-auto sm:min-w-40"
          :color="props.confirmColor"
          :variant="props.confirmVariant"
          :disabled="props.loading"
          @click="handleConfirm"
        >
          <template
            v-if="props.loading"
            #icon-left
          >
            <tact-icon
              class="animate-spin"
              :icon="Loader2"
              :size="16"
            />
          </template>
          {{ confirmLabel }}
        </tact-button>
      </div>
    </div>
  </tact-dialog>
</template>
