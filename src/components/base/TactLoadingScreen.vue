<script setup lang="ts">
import TactSpinner from "../ui/TactSpinner.vue"

const props = withDefaults(
  defineProps<{
    logoSrc?: string
    logoAlt?: string
    spinnerSize?: number
  }>(),
  {
    logoSrc: undefined,
    logoAlt: "",
    spinnerSize: 64
  }
)
</script>

<template>
  <div class="bg-surface fixed inset-0 z-50 flex flex-col items-center justify-center gap-12 px-6">
    <slot name="logo">
      <img
        v-if="props.logoSrc"
        class="h-full max-h-48 w-full max-w-165 object-contain"
        :src="props.logoSrc"
        :alt="props.logoAlt"
      />
    </slot>
    <tact-spinner :size="props.spinnerSize" />
  </div>
</template>
