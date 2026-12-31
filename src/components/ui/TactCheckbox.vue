<script setup lang="ts">
import { useId, useSlots } from "vue"
import { CheckboxIndicator, CheckboxRoot } from "reka-ui"
import { Check, Minus } from "@lucide/vue"
import { useFormControl } from "../../composables/useFormControl"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import type { UiParts } from "../../types"

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Checkbox">
    id?: string
    label?: string
    description?: string
    indeterminate?: boolean
    disabled?: boolean
    class?: string
  }>(),
  {
    ui: undefined,
    id: undefined,
    label: undefined,
    description: undefined,
    disabled: false,
    class: undefined
  }
)
const part = useUiParts("Checkbox", props)
const slots = useSlots()

const model = defineModel<boolean>({ default: false })

const { controlId, labelId, fieldAttrs } = useFormControl(model, { id: () => props.id })
// Reka UI names the box after the label of the field alone, the text next to it would be lost
const textId = useId()
const handleChange = (value: boolean | "indeterminate") => {
  model.value = value === true
}
const hasLabel = () => Boolean(props.label || props.description || slots.default)
</script>

<template>
  <label
    v-if="hasLabel()"
    :class="
      cn(
        'inline-flex gap-2 text-start text-sm text-fg select-none',
        props.description ? 'items-start' : 'items-center',
        props.disabled ? 'cursor-not-allowed text-fg-500' : 'cursor-pointer',
        props.class
      )
    "
  >
    <checkbox-root
      :model-value="props.indeterminate ? 'indeterminate' : model"
      @update:model-value="handleChange"
      v-bind="fieldAttrs"
      :id="controlId"
      :aria-labelledby="labelId && `${labelId} ${textId}`"
      :disabled="props.disabled"
      :class="
        part(
          'root',
          'border-border-200 bg-surface focus-visible:ring-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=unchecked]:border-border-200 data-[state=unchecked]:bg-surface inline-flex size-4.5 shrink-0 cursor-pointer items-center justify-center rounded-xs border-[1.5px] transition-[background,border-color] duration-fast focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
          props.description && 'mt-0.5'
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
        <component
          :is="props.indeterminate ? Minus : Check"
          :size="12"
          :stroke-width="3"
        />
      </checkbox-indicator>
    </checkbox-root>
    <span
      :id="labelId && textId"
      class="min-w-0 flex-1 leading-snug"
    >
      <slot>{{ props.label }}</slot>
      <span
        v-if="props.description"
        class="text-fg-500 mt-0.5 block text-xs font-normal"
      >
        {{ props.description }}
      </span>
    </span>
  </label>

  <checkbox-root
    v-else
    :model-value="props.indeterminate ? 'indeterminate' : model"
    @update:model-value="handleChange"
    v-bind="fieldAttrs"
    :id="controlId"
    :disabled="props.disabled"
    :class="
      part(
        'root',
        'border-border-200 bg-surface focus-visible:ring-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=unchecked]:border-border-200 data-[state=unchecked]:bg-surface inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-xs border-[1.5px] transition-[background,border-color] duration-fast focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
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
      <component
        :is="props.indeterminate ? Minus : Check"
        :size="12"
        :stroke-width="3"
      />
    </checkbox-indicator>
  </checkbox-root>
</template>

<style scoped>
.checkbox-indicator {
  animation: check-in var(--ui-dur-fast, 140ms) var(--ui-ease, cubic-bezier(0.2, 0.8, 0.2, 1)) both;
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
