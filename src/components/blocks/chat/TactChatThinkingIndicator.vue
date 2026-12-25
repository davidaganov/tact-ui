<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    label?: string
  }>(),
  {
    label: undefined
  }
)
</script>

<template>
  <div
    class="text-fg-500 inline-flex items-center gap-2 text-xs"
    role="status"
    aria-live="polite"
  >
    <span
      class="chat-dot-wave inline-flex items-center gap-1"
      aria-hidden="true"
    >
      <span class="bg-primary size-1.5 rounded-full" />
      <span class="bg-primary size-1.5 rounded-full" />
      <span class="bg-primary size-1.5 rounded-full" />
    </span>
    <span v-if="props.label">{{ props.label }}</span>
  </div>
</template>

<style scoped>
.chat-dot-wave span {
  animation: chat-dot-wave 1.2s ease-in-out infinite;
}
.chat-dot-wave span:nth-child(2) {
  animation-delay: 0.16s;
}
.chat-dot-wave span:nth-child(3) {
  animation-delay: 0.32s;
}
@keyframes chat-dot-wave {
  0%,
  80%,
  100% {
    opacity: 0.3;
    transform: translateY(0);
  }
  40% {
    opacity: 1;
    transform: translateY(-2px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .chat-dot-wave span {
    animation-duration: 0.01ms !important;
  }
}
</style>
