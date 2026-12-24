<script setup lang="ts">
import { type Component, computed } from "vue"
import { CircleAlert, CircleCheck, Info, Pin, TriangleAlert, X } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import type { ToastAction, ToastActionVariant, ToastItem, ToastType } from "../../../types"
import UiButton from "../../ui/UiButton.vue"
import UiIcon from "../../ui/UiIcon.vue"
import UiSpinner from "../../ui/UiSpinner.vue"

const ICON_MAP: Record<ToastType, Component> = {
  success: CircleCheck,
  error: CircleAlert,
  warning: TriangleAlert,
  info: Info
}

const STYLE_MAP: Record<ToastType, { container: string; progress: string }> = {
  success: {
    container: "bg-success text-white",
    progress: "bg-white/40"
  },
  error: {
    container: "bg-danger text-white",
    progress: "bg-white/40"
  },
  warning: {
    container: "bg-warning text-white",
    progress: "bg-white/40"
  },
  info: {
    container: "bg-info text-white",
    progress: "bg-white/40"
  }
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

const toastContainerClass = computed(
  () => STYLE_MAP[props.toast.type]?.container ?? STYLE_MAP.info.container
)

const toastProgressClass = computed(
  () => STYLE_MAP[props.toast.type]?.progress ?? STYLE_MAP.info.progress
)

const mapActionVariant = (action: ToastAction): ToastActionVariant => {
  if (action.variant === "outlined" || action.variant === "text") {
    return "ghost"
  }

  if (
    action.variant === "primary" ||
    action.variant === "secondary" ||
    action.variant === "ghost" ||
    action.variant === "danger"
  ) {
    return action.variant
  }

  return "secondary"
}

const handleClose = () => {
  emit("close", props.toast.id)
}
</script>

<template>
  <div
    class="relative overflow-hidden rounded-sm shadow-md"
    role="alert"
    :class="toastContainerClass"
    :data-toast-id="props.toast.id"
    :aria-live="props.toast.type === 'error' ? 'assertive' : 'polite'"
    :aria-label="`${defaultTitle}: ${props.toast.message}`"
  >
    <div
      v-if="props.toast.showProgress && props.toast.timeout && props.toast.timeout > 0"
      class="absolute top-0 right-0 left-0 h-0.75 bg-white/20"
      data-testid="toast-progress-bar"
    >
      <div
        class="h-full transition-[width] duration-75 ease-linear"
        :class="toastProgressClass"
        :style="{ width: `${props.toast.progress ?? 0}%` }"
      />
    </div>

    <div class="p-3">
      <div class="mb-1 flex items-center gap-2">
        <ui-spinner
          v-if="props.toast.loading"
          class="shrink-0 border-2 border-white/30 border-t-white"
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
          class="shrink-0 text-white/80 hover:bg-white/10 hover:text-white"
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
        class="text-sm leading-relaxed opacity-85"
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
            mapActionVariant(action) === 'secondary'
              ? 'border border-white/25 bg-white/15 text-white hover:bg-white/25'
              : ''
          "
          :variant="mapActionVariant(action)"
          @click.stop="action.handler(props.toast.id)"
        >
          {{ action.text }}
        </ui-button>
      </div>
    </div>
  </div>
</template>
