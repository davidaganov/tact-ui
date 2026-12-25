<script setup lang="ts">
import { type Component, computed } from "vue"
import { CircleAlert, CircleCheck, Info, Pin, TriangleAlert, X } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { colorClasses } from "../../../lib/appearance"
import type { ToastItem, ToastType } from "../../../types"
import UiButton from "../../ui/UiButton.vue"
import UiIcon from "../../ui/UiIcon.vue"
import UiSpinner from "../../ui/UiSpinner.vue"

const ICON_MAP: Record<ToastType, Component> = {
  success: CircleCheck,
  error: CircleAlert,
  warning: TriangleAlert,
  info: Info
}

const TONE_MAP: Record<ToastType, string> = {
  success: colorClasses.success,
  error: colorClasses.danger,
  warning: colorClasses.warning,
  info: colorClasses.info
}

const props = defineProps<{
  toast: ToastItem
}>()

const emit = defineEmits<{
  (e: "close", id: string): void
}>()

const { messages } = useUiKitConfig()

const toastIcon = computed<Component | undefined>(
  () => props.toast.icon ?? ICON_MAP[props.toast.type]
)

const defaultTitle = computed(() => {
  if (props.toast.title) return props.toast.title

  const toastMessages = messages.value.toast
  const titleMap: Record<ToastType, string> = {
    success: toastMessages.success,
    error: toastMessages.error,
    warning: toastMessages.warning,
    info: toastMessages.information
  }

  return titleMap[props.toast.type] || toastMessages.notification
})

const toneClass = computed(() => TONE_MAP[props.toast.type] ?? TONE_MAP.info)

const handleClose = () => {
  emit("close", props.toast.id)
}
</script>

<template>
  <div
    class="relative overflow-hidden rounded-sm bg-(--tone) text-(--on) shadow-md"
    :role="props.toast.type === 'error' ? 'alert' : 'status'"
    :class="toneClass"
    :data-toast-id="props.toast.id"
    :aria-live="props.toast.type === 'error' ? 'assertive' : 'polite'"
    :aria-label="`${defaultTitle}: ${props.toast.message}`"
  >
    <div
      v-if="props.toast.showProgress && props.toast.timeout && props.toast.timeout > 0"
      class="absolute top-0 right-0 left-0 h-0.75 bg-current/20"
      data-testid="toast-progress-bar"
    >
      <div
        class="h-full bg-current/40 transition-[width] duration-75 ease-linear"
        :style="{ width: `${props.toast.progress ?? 0}%` }"
      />
    </div>

    <div class="p-3">
      <div class="mb-1 flex items-center gap-2">
        <ui-spinner
          v-if="props.toast.loading"
          class="shrink-0 border-2 border-current/30 border-t-current"
          :size="16"
        />
        <ui-icon
          v-else-if="toastIcon"
          class="shrink-0 opacity-90"
          :icon="toastIcon"
          :size="16"
        />
        <div class="flex-1 text-sm font-semibold">
          {{ defaultTitle }}
          <ui-icon
            v-if="props.toast.timeout === -1"
            class="ml-1 inline opacity-75"
            :icon="Pin"
            :size="12"
            :title="messages.toast.persistent"
          />
        </div>
        <ui-button
          v-if="props.toast.closable !== false"
          variant="ghost"
          size="xs"
          icon
          class="shrink-0 text-current hover:bg-current/15"
          :aria-label="messages.common.close"
          @click.stop="handleClose"
        >
          <ui-icon
            :icon="X"
            :size="16"
          />
        </ui-button>
      </div>

      <p
        v-if="props.toast.message"
        class="text-sm leading-relaxed"
      >
        {{ props.toast.message }}
      </p>

      <div
        v-if="props.toast.actions && props.toast.actions.length > 0"
        class="mt-2 flex gap-2"
      >
        <ui-button
          v-for="(action, index) in props.toast.actions"
          :key="index"
          size="sm"
          class="flex-1 tracking-wider"
          :class="
            !action.color && !action.variant
              ? 'border border-current/40 bg-transparent text-current hover:bg-current/15'
              : ''
          "
          :color="action.color"
          :variant="action.variant ?? 'soft'"
          @click.stop="action.handler(props.toast.id)"
        >
          {{ action.text }}
        </ui-button>
      </div>
    </div>
  </div>
</template>
