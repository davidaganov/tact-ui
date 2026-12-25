<script setup lang="ts">
import { computed } from "vue"
import { WifiOff } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import TactIcon from "../ui/TactIcon.vue"

const props = withDefaults(
  defineProps<{
    message?: string
  }>(),
  {
    message: undefined
  }
)

const { messages } = useUiKitConfig()
const resolvedMessage = computed(() => props.message ?? messages.value.offlineBanner.message)
</script>

<template>
  <div class="fixed top-2 left-0 z-50 h-full w-full px-2">
    <div
      class="border-danger/30 bg-danger-light text-danger-ink relative z-10 flex items-center justify-between gap-4 rounded-lg border p-4"
      role="alert"
    >
      <div class="flex min-w-0 items-center gap-3">
        <tact-icon
          class="shrink-0"
          :icon="WifiOff"
          :size="20"
        />
        <p class="text-sm">{{ resolvedMessage }}</p>
      </div>
      <div
        v-if="$slots.actions"
        class="shrink-0"
      >
        <slot name="actions" />
      </div>
    </div>
    <div class="fixed top-0 left-0 h-full w-full bg-black/40" />
  </div>
</template>
