<script setup lang="ts">
import type { Component } from "vue"
import TactCard from "../../ui/TactCard.vue"
import TactIcon from "../../ui/TactIcon.vue"

const props = withDefaults(
  defineProps<{
    title: string
    icon?: Component
    subtitle?: string
    card?: boolean
    fullHeight?: boolean
  }>(),
  {
    icon: undefined,
    subtitle: undefined,
    card: true,
    fullHeight: false
  }
)
</script>

<template>
  <section
    class="flex flex-col"
    :class="props.fullHeight ? 'h-full' : 'shrink-0'"
  >
    <div
      class="flex items-center gap-2 px-1"
      :class="props.card ? 'mb-2' : 'mb-3'"
    >
      <tact-icon
        v-if="props.icon"
        class="text-primary-500"
        :icon="props.icon"
        :size="16"
      />
      <h3 class="text-body-md text-fg font-semibold">
        {{ props.title }}
      </h3>
      <div
        v-if="$slots.action"
        class="ml-auto shrink-0"
      >
        <slot name="action" />
      </div>
    </div>

    <p
      v-if="props.subtitle"
      class="text-body-sm text-fg-500 mb-2 px-1"
    >
      {{ props.subtitle }}
    </p>

    <tact-card
      v-if="props.card"
      class="flex flex-1 flex-col"
    >
      <slot />
    </tact-card>
    <slot v-else />
  </section>
</template>
