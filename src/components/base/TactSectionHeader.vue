<script setup lang="ts">
import type { Component } from "vue"
import TactIcon from "../ui/TactIcon.vue"

const props = withDefaults(
  defineProps<{
    title?: string
    icon?: Component | null
    iconBg?: string
    iconColor?: string
    iconSize?: number
    count?: number | string
  }>(),
  {
    title: "",
    icon: null,
    iconBg: "bg-primary-50",
    iconColor: "text-primary-500",
    iconSize: 15,
    count: undefined
  }
)
</script>

<template>
  <div class="flex flex-wrap items-center gap-2.5">
    <div
      v-if="props.icon || $slots.icon"
      class="flex size-(--ui-control-h-xs) shrink-0 items-center justify-center rounded-md"
      :class="props.iconBg"
    >
      <slot name="icon">
        <tact-icon
          v-if="props.icon"
          :class="props.iconColor"
          :icon="props.icon"
          :size="props.iconSize"
        />
      </slot>
    </div>

    <slot name="title">
      <h2
        v-if="props.title"
        class="min-w-0 text-body-md text-fg font-bold wrap-anywhere"
      >
        {{ props.title }}
      </h2>
    </slot>

    <div
      v-if="$slots.actions"
      class="flex flex-wrap items-center gap-2"
    >
      <slot name="actions" />
    </div>

    <span
      v-if="props.count !== undefined || $slots.count"
      class="text-label-sm text-fg-500 ml-auto"
    >
      <slot name="count">
        {{ props.count }}
      </slot>
    </span>
  </div>
</template>
