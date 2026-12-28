<script setup lang="ts">
import { computed, useAttrs, useId, useSlots } from "vue"
import { SwitchRoot, SwitchThumb } from "reka-ui"
import { useFormControl } from "../../composables/useFormControl"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Switch">
    id?: string
    disabled?: boolean
    label?: string
    class?: string
  }>(),
  {
    ui: undefined,
    id: undefined,
    disabled: false,
    label: undefined,
    class: undefined
  }
)
const part = useUiParts("Switch", props)

const model = defineModel<boolean>({ default: false })
const generatedId = useId()
const { controlId, labelId, fieldAttrs } = useFormControl(model, { id: () => props.id })
const resolvedId = computed(() => controlId.value ?? generatedId)

const slots = useSlots()
const textId = useId()
// Reka UI names the switch after the label of the field alone, the text next to it would be lost
const nameAttrs = () =>
  labelId.value && (props.label || slots.default)
    ? { "aria-labelledby": `${labelId.value} ${textId}` }
    : {}

const attrs = useAttrs()
// `aria-label` and similar describe the switch itself, the rest belongs to the wrapper
const pickAttrs = (isForSwitch: boolean) =>
  Object.fromEntries(
    Object.entries(attrs).filter(([name]) => name.startsWith("aria-") === isForSwitch)
  )
</script>

<template>
  <div
    v-bind="pickAttrs(false)"
    :class="part('root', 'inline-flex items-center gap-2.5')"
  >
    <switch-root
      v-bind="{ ...pickAttrs(true), ...fieldAttrs, ...nameAttrs() }"
      :id="resolvedId"
      v-model="model"
      :disabled="props.disabled"
      :class="
        part(
          'track',
          'peer inline-flex h-(--ui-control-h-xs) w-[calc(2*var(--ui-control-h-xs)-4px)] shrink-0 cursor-pointer items-center rounded-(--ui-radius-control) border-2 border-transparent bg-border-200 enabled:hover:bg-border-300 transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-surface focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:enabled:hover:bg-primary/85',
          props.class
        )
      "
    >
      <switch-thumb
        :class="
          part(
            'thumb',
            'pointer-events-none block size-[calc(var(--ui-control-h-xs)-4px)] rounded-[max(0px,calc(var(--ui-radius-control)-2px))] bg-surface transition-[inset-inline-start] duration-fast relative start-0 data-[state=checked]:start-[calc(var(--ui-control-h-xs)-4px)]'
          )
        "
      />
    </switch-root>

    <label
      v-if="props.label || $slots.default"
      :id="labelId && textId"
      :class="
        part(
          'label',
          'cursor-pointer select-none text-body-md text-fg peer-disabled:cursor-not-allowed peer-disabled:opacity-50'
        )
      "
      :for="resolvedId"
    >
      <slot>{{ props.label }}</slot>
    </label>
  </div>
</template>
