<script setup lang="ts">
import { Check } from "@lucide/vue"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"
import TactCard from "../ui/TactCard.vue"
import TactIcon from "../ui/TactIcon.vue"

const props = defineProps<{
  ui?: UiParts<"PricingCard">
  title: string
  price: string
  features: readonly string[]
}>()

const part = useUiParts("PricingCard", props)
</script>
<template>
  <tact-card :class="part('root', 'min-w-0 space-y-(--ui-gap) wrap-anywhere')">
    <h3 class="font-semibold">{{ props.title }}</h3>
    <div :class="part('price', 'text-h2')">
      {{ props.price }}
      <slot name="suffix" />
    </div>
    <ul :class="part('features', 'space-y-2 text-sm')">
      <li
        v-for="feature in props.features"
        :key="feature"
        class="flex items-start gap-2"
      >
        <tact-icon
          :icon="Check"
          :size="16"
          class="text-success shrink-0"
        />
        {{ feature }}
      </li>
    </ul>
    <div
      v-if="$slots.default"
      :class="part('footer')"
    >
      <slot />
    </div>
  </tact-card>
</template>
