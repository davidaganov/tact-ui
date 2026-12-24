<script setup lang="ts">
import { computed, useId } from "vue"
import { SwitchRoot, SwitchThumb } from "reka-ui"
import { cn } from "../../lib/cn"

const props = withDefaults(
  defineProps<{
    id?: string
    disabled?: boolean
    label?: string
    class?: string
  }>(),
  {
    id: undefined,
    disabled: false,
    label: undefined,
    class: undefined
  }
)

const model = defineModel<boolean>({ default: false })
const generatedId = useId()
const id = computed(() => props.id ?? generatedId)
</script>

<template>
  <div class="inline-flex items-center gap-2.5">
    <switch-root
      :id="id"
      v-model="model"
      :disabled="props.disabled"
      :class="
        cn(
          'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent bg-border-200 transition-colors duration-180 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary',
          props.class
        )
      "
    >
      <switch-thumb
        class="pointer-events-none block size-5 rounded-full bg-surface shadow-1 transition-transform duration-180 data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0"
      />
    </switch-root>

    <label
      v-if="props.label || $slots.default"
      class="cursor-pointer select-none text-body-md text-fg peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
      :for="id"
    >
      <slot>{{ props.label }}</slot>
    </label>
  </div>
</template>
