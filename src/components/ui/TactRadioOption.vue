<script setup lang="ts">
import { RadioGroupIndicator, RadioGroupItem } from "reka-ui"

const props = defineProps<{
  value: string
  clearable?: boolean
  checked?: boolean
  disabled?: boolean
}>()

const emit = defineEmits<{ clear: [] }>()

const clearIfChecked = (event: MouseEvent) => {
  if (!props.clearable || !props.checked) return
  event.preventDefault()
  event.stopImmediatePropagation()
  emit("clear")
}
</script>

<template>
  <radio-group-item
    class="text-fg-700 hover:text-fg focus-visible:ring-primary flex cursor-pointer items-center gap-2 rounded-sm text-start text-sm data-disabled:cursor-not-allowed data-disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none"
    :value="props.value"
    :disabled="props.disabled"
    @click.capture="clearIfChecked"
  >
    <span
      class="border-border-200 grid size-5 shrink-0 place-items-center rounded-(--ui-radius-xs) border"
    >
      <radio-group-indicator class="bg-primary block size-2.5 rounded-(--ui-radius-xs)" />
    </span>
    <slot />
  </radio-group-item>
</template>
