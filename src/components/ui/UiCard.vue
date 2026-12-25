<script setup lang="ts">
import { computed } from "vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import type { CardVariant, UiParts } from "../../types"

const variants: Record<CardVariant, string> = {
  flat: "bg-(--ui-card-bg)",
  outlined: "border border-(--ui-card-border) bg-(--ui-card-bg)",
  elevated: "bg-(--ui-card-bg) shadow-(--ui-card-shadow)",
  tinted: "bg-primary-50",
  glass:
    "border border-(--ui-card-border) bg-(--ui-card-bg)/75 shadow-(--ui-card-shadow) backdrop-blur"
}
const props = withDefaults(
  defineProps<{ ui?: UiParts<"Card">; variant?: CardVariant; padding?: boolean; class?: string }>(),
  { ui: undefined, variant: undefined, padding: undefined, class: undefined }
)
const part = useUiParts("Card", props)

const { components } = useUiKitConfig()
const variant = computed(() => props.variant ?? components.value.Card?.variant)
const padded = computed(() => props.padding ?? components.value.Card?.padding ?? true)
</script>
<template>
  <div
    :class="
      cn(
        'shrink-0 overflow-hidden rounded-(--ui-card-radius)',
        variant ? variants[variant] : 'ui-panel',
        padded && 'p-(--ui-card-padding) sm:p-(--ui-card-padding-wide)',
        part('root'),
        props.class
      )
    "
  >
    <header
      v-if="$slots.header"
      :class="part('header')"
    >
      <slot name="header" />
    </header>
    <div
      v-if="$slots.header || $slots.footer || part('body')"
      :class="part('body')"
    >
      <slot />
    </div>
    <slot v-else />
    <footer
      v-if="$slots.footer"
      :class="part('footer')"
    >
      <slot name="footer" />
    </footer>
  </div>
</template>
