<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue"
import { Check, Copy } from "@lucide/vue"
import type { ButtonSize, ButtonVariant, UiColor } from "../../types"
import TactButton from "./TactButton.vue"
import TactIcon from "./TactIcon.vue"

const props = withDefaults(
  defineProps<{
    value: string
    label?: string
    copiedLabel?: string
    duration?: number
    color?: UiColor
    variant?: ButtonVariant
    size?: ButtonSize
    iconOnly?: boolean
    iconSize?: number
    disabled?: boolean
    title?: string
    ariaLabel?: string
  }>(),
  {
    label: undefined,
    copiedLabel: undefined,
    duration: 1500,
    color: "neutral",
    variant: "outline",
    size: "sm",
    iconOnly: false,
    iconSize: 14,
    disabled: false,
    title: undefined,
    ariaLabel: undefined
  }
)

const emit = defineEmits<{
  copied: [value: string]
}>()

const copied = ref(false)
let resetTimer: ReturnType<typeof setTimeout> | null = null

const handleCopy = async () => {
  if (props.disabled || !props.value) return
  try {
    await navigator.clipboard.writeText(props.value)
    copied.value = true
    emit("copied", props.value)
    if (resetTimer) clearTimeout(resetTimer)
    resetTimer = setTimeout(() => {
      copied.value = false
      resetTimer = null
    }, props.duration)
  } catch {
    // clipboard API may be unavailable in insecure contexts
  }
}

onBeforeUnmount(() => {
  if (resetTimer) clearTimeout(resetTimer)
})
</script>

<template>
  <tact-button
    type="button"
    :color="props.color"
    :variant="props.variant"
    :size="props.size"
    :icon="props.iconOnly"
    :disabled="props.disabled"
    :title="props.title"
    :aria-label="props.ariaLabel ?? (props.iconOnly ? (props.title ?? 'Copy') : undefined)"
    @click="handleCopy"
  >
    <tact-icon
      :icon="copied ? Check : Copy"
      :size="props.iconSize"
      :class="copied ? 'text-success-ink' : undefined"
    />
    <span v-if="!props.iconOnly && (props.label || props.copiedLabel)">
      {{ copied ? (props.copiedLabel ?? props.label) : props.label }}
    </span>
  </tact-button>
</template>
