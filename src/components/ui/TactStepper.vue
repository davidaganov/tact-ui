<script setup lang="ts">
import { StepperItem, StepperRoot, StepperTitle, StepperTrigger } from "reka-ui"
import { Check } from "@lucide/vue"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"

const props = withDefaults(
  defineProps<{
    steps: readonly { label: string; disabled?: boolean; error?: string }[]
    label: string
    vertical?: boolean
    linear?: boolean
    ui?: UiParts<"Stepper">
  }>(),
  {
    vertical: false,
    linear: true,
    ui: undefined
  }
)
const model = defineModel<number>({ default: 1 })
const part = useUiParts("Stepper", props)
const blocked = (step: number) => step > model.value && Boolean(props.steps[model.value - 1]?.error)
const change = (step: number | undefined) => {
  if (step && !blocked(step)) model.value = step
}
</script>
<template>
  <stepper-root
    :model-value="model"
    :aria-label="props.label"
    :orientation="props.vertical ? 'vertical' : 'horizontal'"
    :linear="props.linear"
    :class="part('root', 'flex gap-2', props.vertical ? 'flex-col' : 'flex-wrap')"
    @update:model-value="change"
  >
    <stepper-item
      v-for="(step, index) in props.steps"
      :key="index"
      :step="index + 1"
      :disabled="step.disabled || blocked(index + 1)"
      :class="part('item', 'min-w-0')"
    >
      <stepper-trigger
        :class="
          part(
            'trigger',
            'flex min-h-(--ui-control-h-md) min-w-0 max-w-full cursor-pointer items-center gap-2 wrap-anywhere rounded-(--ui-button-radius) px-2 text-sm font-medium text-fg focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:text-fg-500',
            model === index + 1 && 'bg-primary-50'
          )
        "
      >
        <span
          aria-hidden="true"
          class="inline-flex h-(--ui-control-h-xs) aspect-square items-center justify-center rounded-(--ui-badge-radius) text-xs tabular-nums"
          :class="
            model >= index + 1 ? 'bg-primary text-(--ui-primary-on)' : 'bg-surface-100 text-fg-700'
          "
        >
          <check
            v-if="model > index + 1"
            :size="14"
          />
          <template v-else>{{ index + 1 }}</template>
        </span>
        <stepper-title as="span">{{ step.label }}</stepper-title>
      </stepper-trigger>
      <p
        v-if="step.error"
        role="alert"
        class="text-danger-ink text-xs"
      >
        {{ step.error }}
      </p>
    </stepper-item>
  </stepper-root>
</template>
