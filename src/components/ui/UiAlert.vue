<script setup lang="ts">
import { type Component, computed, type HTMLAttributes } from "vue"
import { cva, type VariantProps } from "class-variance-authority"
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { cn } from "../../lib/cn"
import UiIcon from "./UiIcon.vue"

type AlertVariant = NonNullable<VariantProps<typeof alertVariants>["variant"]>

const alertVariants = cva(
  "relative flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-body-md transition-colors",
  {
    variants: {
      variant: {
        info: "border-info/25 bg-info-50 text-fg",
        success: "border-success/25 bg-success-light text-success-on",
        warning: "border-warning/30 bg-warning-50 text-warning-on",
        danger: "border-danger/25 bg-danger-light text-danger",
        neutral: "border-border-200 bg-surface-50 text-fg"
      }
    },
    defaultVariants: {
      variant: "info"
    }
  }
)

const DEFAULT_ICONS: Record<AlertVariant, Component> = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
  neutral: Info
}

const ICON_COLORS: Record<AlertVariant, string> = {
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  neutral: "text-fg-500"
}

const props = withDefaults(
  defineProps<{
    variant?: AlertVariant
    title?: string
    icon?: Component | false
    closable?: boolean
    class?: HTMLAttributes["class"]
  }>(),
  {
    variant: "info",
    title: undefined,
    icon: undefined,
    closable: false,
    class: undefined
  }
)

const emit = defineEmits<{
  (e: "close"): void
}>()

const { messages } = useUiKitConfig()

const resolvedIcon = computed(() => {
  if (props.icon === false) return null
  return props.icon ?? DEFAULT_ICONS[props.variant]
})

const handleClose = () => {
  emit("close")
}
</script>

<template>
  <div
    role="alert"
    :class="cn(alertVariants({ variant: props.variant }), props.class)"
  >
    <ui-icon
      v-if="resolvedIcon"
      class="mt-0.5 shrink-0"
      :class="ICON_COLORS[props.variant]"
      :icon="resolvedIcon"
      :size="18"
    />

    <div class="min-w-0 flex-1 space-y-1">
      <div
        v-if="props.title"
        class="text-label-md font-semibold"
      >
        {{ props.title }}
      </div>
      <div class="text-body-sm leading-relaxed">
        <slot />
      </div>
    </div>

    <button
      v-if="props.closable"
      type="button"
      class="shrink-0 cursor-pointer rounded-sm p-1 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      :aria-label="messages.common.close"
      @click="handleClose"
    >
      <ui-icon
        :icon="X"
        :size="16"
      />
    </button>
  </div>
</template>
