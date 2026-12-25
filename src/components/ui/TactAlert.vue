<script setup lang="ts">
import { type Component, computed, type HTMLAttributes } from "vue"
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { colorClasses, toneStyle } from "../../lib/appearance"
import type { AlertVariant, UiColor, UiParts } from "../../types"
import TactIcon from "./TactIcon.vue"

const variants: Record<AlertVariant, string> = {
  soft: "border-(--tone)/25 bg-(--soft) text-(--ink)",
  solid: "border-transparent bg-(--tone) text-(--on)",
  outline: "border-(--tone)/50 text-(--ink)",
  accent: "border-border-200 bg-surface ps-6 text-fg"
}

const DEFAULT_ICONS: Record<UiColor, Component> = {
  secondary: Info,
  primary: Info,
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
  neutral: Info
}

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Alert">
    color?: UiColor
    variant?: AlertVariant
    title?: string
    icon?: Component | false
    closable?: boolean
    class?: HTMLAttributes["class"]
  }>(),
  {
    ui: undefined,
    color: undefined,
    variant: undefined,
    title: undefined,
    icon: undefined,
    closable: false,
    class: undefined
  }
)
const part = useUiParts("Alert", props)

const emit = defineEmits<{
  (e: "close"): void
}>()

const { messages, components } = useUiKitConfig()
const color = computed(() => props.color ?? components.value.Alert?.color ?? "info")
const variant = computed(() => props.variant ?? components.value.Alert?.variant ?? "soft")

const resolvedIcon = computed(() => {
  if (props.icon === false) return null
  return props.icon ?? DEFAULT_ICONS[color.value] ?? Info
})

const handleClose = () => {
  emit("close")
}
</script>

<template>
  <div
    :role="color === 'danger' ? 'alert' : 'status'"
    :style="toneStyle(color)"
    :class="
      part(
        'root',
        'relative flex w-full items-start gap-3 rounded-(--ui-alert-radius) border px-4 py-3 text-body-md transition-colors',
        colorClasses[color],
        variants[variant],
        props.class
      )
    "
  >
    <span
      v-if="variant === 'accent'"
      aria-hidden="true"
      class="bg-(--tone) pointer-events-none absolute inset-y-3 start-3 w-0.5 rounded-full"
    />
    <tact-icon
      v-if="resolvedIcon"
      :class="
        part('icon', 'mt-0.5 shrink-0', variant === 'solid' ? 'text-current' : 'text-(--tone)')
      "
      :icon="resolvedIcon"
      :size="18"
    />

    <div class="min-w-0 flex-1 space-y-1">
      <div
        v-if="props.title"
        :class="part('title', 'text-label-md font-semibold')"
      >
        {{ props.title }}
      </div>
      <div :class="part('body', 'text-body-sm leading-relaxed')">
        <slot />
      </div>
    </div>

    <button
      v-if="props.closable"
      type="button"
      :class="
        part(
          'close',
          'shrink-0 cursor-pointer rounded-sm p-1 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
        )
      "
      :aria-label="messages.common.close"
      @click="handleClose"
    >
      <tact-icon
        :icon="X"
        :size="16"
      />
    </button>
  </div>
</template>
