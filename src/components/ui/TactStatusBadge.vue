<script setup lang="ts">
import { computed } from "vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { colorClasses, toneStyle } from "../../lib/appearance"
import type { StatusBadgeSize, StatusBadgeVariant, UiColor, UiParts } from "../../types"

const variants: Record<StatusBadgeVariant, string> = {
  soft: "border-transparent bg-(--soft) text-(--ink)",
  solid: "border-transparent bg-(--tone) text-(--on)",
  outline: "border-(--tone)/40 text-(--ink)",
  dot: "border-transparent text-fg"
}
const sizes: Record<StatusBadgeSize, string> = {
  xxs: "h-(--ui-control-h-xxs) px-2 text-[10px] leading-none",
  xs: "h-(--ui-control-h-xs) px-2.5 text-label-sm leading-none",
  sm: "h-(--ui-control-h-sm) px-3 text-xs leading-none",
  md: "h-(--ui-control-h-md) px-3.5 text-sm leading-none"
}
const props = defineProps<{
  ui?: UiParts<"StatusBadge">
  label: string
  color?: UiColor
  variant?: StatusBadgeVariant
  size?: StatusBadgeSize
}>()
const part = useUiParts("StatusBadge", props)

const { components } = useUiKitConfig()
const color = computed(() => props.color ?? components.value.StatusBadge?.color ?? "neutral")
const variant = computed(() => props.variant ?? components.value.StatusBadge?.variant ?? "soft")
const size = computed<StatusBadgeSize>(
  () => props.size ?? components.value.StatusBadge?.size ?? "xs"
)
</script>

<template>
  <span
    :data-ui-badge="variant"
    :style="toneStyle(color)"
    :class="
      part(
        'root',
        'inline-flex items-center gap-1.5 rounded-(--ui-badge-radius) border font-semibold whitespace-nowrap',
        colorClasses[color],
        variants[variant],
        sizes[size]
      )
    "
  >
    <span
      v-if="variant === 'dot'"
      :class="part('dot', 'size-1.5 shrink-0 rounded-xs bg-(--tone)')"
    />
    {{ props.label }}
  </span>
</template>
