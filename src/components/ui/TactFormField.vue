<script setup lang="ts">
import { Info } from "@lucide/vue"
import TactIcon from "./TactIcon.vue"
import TactTooltip from "./TactTooltip.vue"

const props = defineProps<{
  label?: string
  tooltip?: string
  error?: string
  hint?: string
  forId?: string
  required?: boolean
}>()
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.5">
    <div
      v-if="props.label || $slots.label"
      class="flex items-center gap-1.5"
    >
      <label
        class="text-fg-500 text-xs font-medium tracking-wide"
        :for="props.forId"
      >
        <slot name="label">
          {{ props.label }}
        </slot>
        <span
          v-if="props.required"
          class="text-danger-ink ml-0.5"
        >
          *
        </span>
      </label>
      <tact-tooltip
        v-if="props.tooltip"
        :content="props.tooltip"
      >
        <tact-icon
          :icon="Info"
          :size="14"
          class="text-fg-500 hover:text-fg cursor-help transition-colors"
        />
      </tact-tooltip>
    </div>

    <div class="min-w-0">
      <slot />
    </div>

    <p
      v-if="props.hint && !props.error"
      class="text-fg-500 text-xs leading-snug"
    >
      {{ props.hint }}
    </p>

    <transition
      enter-active-class="transition-all duration-fast ease-out"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition-all duration-fast ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-1"
    >
      <slot
        v-if="props.error || $slots.error"
        name="error"
      >
        <span
          v-if="props.error"
          class="text-danger-ink text-xs leading-snug"
        >
          {{ props.error }}
        </span>
      </slot>
    </transition>
  </div>
</template>
