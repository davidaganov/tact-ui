<script setup lang="ts">
import { CheckboxIndicator, CheckboxRoot } from "reka-ui"
import { Check } from "@lucide/vue"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Checkbox">
    id?: string
    disabled?: boolean
    class?: string
  }>(),
  {
    ui: undefined,
    id: undefined,
    disabled: false,
    class: undefined
  }
)
const part = useUiParts("Checkbox", props)

const model = defineModel<boolean>({ default: false })
</script>

<template>
  <checkbox-root
    v-model="model"
    :id="props.id"
    :disabled="props.disabled"
    :class="
      part(
        'root',
        'border-border-200 bg-surface focus-visible:ring-primary/40 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=unchecked]:border-border-200 data-[state=unchecked]:bg-surface inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-xs border-[1.5px] transition-[background,border-color] duration-180 focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
        props.class
      )
    "
  >
    <checkbox-indicator
      :class="
        part(
          'indicator',
          'checkbox-indicator flex items-center justify-center text-(--ui-primary-on)'
        )
      "
    >
      <check
        :size="12"
        :stroke-width="3"
      />
    </checkbox-indicator>
  </checkbox-root>
</template>

<style scoped>
.checkbox-indicator {
  animation: check-in 140ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

@keyframes check-in {
  from {
    opacity: 0;
    transform: scale(0.5);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
</style>
