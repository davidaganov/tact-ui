<script setup lang="ts">
import { computed, useAttrs, useId } from "vue"
import { SwitchRoot, SwitchThumb } from "reka-ui"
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
const id = computed(() => props.id ?? generatedId)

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
      v-bind="pickAttrs(true)"
      :id="id"
      v-model="model"
      :disabled="props.disabled"
      :class="
        part(
          'track',
          'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent bg-border-200 transition-colors duration-180 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary',
          props.class
        )
      "
    >
      <switch-thumb
        :class="
          part(
            'thumb',
            'pointer-events-none block size-5 rounded-full bg-surface shadow-1 transition-transform duration-180 data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0'
          )
        "
      />
    </switch-root>

    <label
      v-if="props.label || $slots.default"
      :class="
        part(
          'label',
          'cursor-pointer select-none text-body-md text-fg peer-disabled:cursor-not-allowed peer-disabled:opacity-50'
        )
      "
      :for="id"
    >
      <slot>{{ props.label }}</slot>
    </label>
  </div>
</template>
