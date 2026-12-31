<script setup lang="ts">
import { computed, useTemplateRef } from "vue"
import { useSpotlight } from "../../composables/useSpotlight"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { colorClasses, toneStyle } from "../../lib/appearance"
import { cn } from "../../lib/cn"
import type { CardVariant, UiColor, UiParts } from "../../types"

const variants: Record<CardVariant, string> = {
  flat: "border border-transparent bg-(--ui-card-bg)",
  outlined: "border border-(--ui-card-border) bg-(--ui-card-bg)",
  elevated: "border border-transparent bg-(--ui-card-bg) shadow-(--ui-card-shadow)",
  tinted: "border border-transparent bg-(--soft)",
  pastel: "border border-[color-mix(in_srgb,var(--tone)_20%,transparent)] bg-(--soft) text-(--ink)",
  // The far end moves away from the text color: it is darker under light text and lighter under dark
  // text. A browser that cannot invert the color shows the card without the gradient.
  gradient:
    "border border-transparent [--away:rgb(from_var(--on)_calc(255_-_r)_calc(255_-_g)_calc(255_-_b))] bg-(--tone) bg-[linear-gradient(135deg,var(--tone),color-mix(in_srgb,var(--tone)_76%,var(--away)))] text-(--on)",
  glass:
    "border border-(--ui-card-border) bg-(--ui-card-bg)/75 shadow-(--ui-card-shadow) backdrop-blur"
}
const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Card">
    variant?: CardVariant
    color?: UiColor
    padding?: boolean
    spotlight?: boolean
    class?: string
  }>(),
  {
    ui: undefined,
    variant: undefined,
    color: undefined,
    padding: undefined,
    spotlight: undefined,
    class: undefined
  }
)
const part = useUiParts("Card", props)

const { components } = useUiKitConfig()
const variant = computed(() => props.variant ?? components.value.Card?.variant)
const color = computed<UiColor>(() => props.color ?? components.value.Card?.color ?? "primary")
const needsTone = computed(
  () => variant.value === "tinted" || variant.value === "pastel" || variant.value === "gradient"
)
const toneClass = computed(() => (needsTone.value ? colorClasses[color.value] : undefined))
const customTone = computed(() => (needsTone.value ? toneStyle(color.value) : undefined))
const padded = computed(() => props.padding ?? components.value.Card?.padding ?? true)
const root = useTemplateRef<HTMLElement>("root")
const spotlight = computed(() => props.spotlight ?? components.value.Card?.spotlight ?? false)
useSpotlight(root, spotlight)
</script>
<template>
  <div
    ref="root"
    :data-ui-card="variant ?? 'default'"
    :data-ui-spotlight="spotlight ? '' : undefined"
    :data-ui-gradient="variant === 'gradient' ? '' : undefined"
    :style="customTone"
    :class="
      cn(
        'min-w-0 max-w-full shrink-0 overflow-hidden rounded-(--ui-card-radius)',
        toneClass,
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
