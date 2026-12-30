<script setup lang="ts">
import { ref } from "vue"
import { CheckCircle2, PartyPopper, RotateCcw } from "@lucide/vue"
import { TactButton, TactIcon } from "../../../src"
import { TactConfetti } from "../../../src/confetti"

const props = defineProps<{
  options: Record<string, unknown>
}>()

const confettiRef = ref<InstanceType<typeof TactConfetti> | null>(null)
const completed = ref(false)
const burstCount = ref(0)

const handleComplete = async () => {
  completed.value = true
  burstCount.value += 1
  await confettiRef.value?.fire()
}

const handleReset = () => {
  confettiRef.value?.reset()
  completed.value = false
}
</script>

<template>
  <tact-confetti
    ref="confettiRef"
    v-bind="props.options"
    :origin="{ x: 0.5, y: 0.85 }"
    class="flex min-h-72 w-full items-center justify-center rounded-(--ui-card-radius) border border-border-200 bg-surface p-6"
  >
    <div class="flex flex-col items-center gap-3 text-center">
      <div class="flex size-11 items-center justify-center rounded-full bg-primary-50 text-primary">
        <tact-icon
          :icon="completed ? CheckCircle2 : PartyPopper"
          :size="22"
        />
      </div>
      <div class="space-y-1">
        <h3 class="text-sm font-semibold text-fg">
          {{ completed ? "Setup complete" : "Finish onboarding wizard" }}
        </h3>
        <p
          role="status"
          aria-live="polite"
          class="text-xs text-fg-500"
        >
          {{
            completed
              ? `Celebration fired (${burstCount}) using active theme primary & secondary colors.`
              : "Trigger confetti manually; respects prefers-reduced-motion."
          }}
        </p>
      </div>
      <div class="flex items-center gap-2 pt-1">
        <tact-button
          size="sm"
          variant="solid"
          :prepend-icon="PartyPopper"
          @click="handleComplete"
        >
          Celebrate
        </tact-button>
        <tact-button
          v-if="completed"
          size="sm"
          variant="ghost"
          :prepend-icon="RotateCcw"
          @click="handleReset"
        >
          Reset
        </tact-button>
      </div>
    </div>
  </tact-confetti>
</template>
