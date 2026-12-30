<script setup lang="ts">
import { computed, watch } from "vue"
import TactButton from "./TactButton.vue"
import TactPopover from "./TactPopover.vue"

const props = withDefaults(
  defineProps<{
    label: string
    description?: string
    side?: "top" | "bottom" | "left" | "right"
    pulse?: boolean
    disabled?: boolean
    size?: "xs" | "sm" | "md"
  }>(),
  { pulse: true, size: "xs", side: "top", description: undefined }
)
const open = defineModel<boolean>("open", { default: false })
const visible = computed({
  get: () => !props.disabled && open.value,
  set: (value: boolean) => {
    if (!value || !props.disabled) open.value = value
  }
})
watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) open.value = false
  },
  { immediate: true }
)
</script>
<template>
  <tact-popover
    v-model:open="visible"
    content-class="ui-hotspot-panel"
    :side="props.side"
    align="center"
  >
    <template #trigger>
      <slot
        name="trigger"
        :open="visible"
        :disabled="props.disabled"
      >
        <tact-button
          icon-only
          :size="props.size"
          :aria-label="props.label"
          :disabled="props.disabled"
          variant="ghost"
          class="relative rounded-full"
        >
          <slot name="marker">
            <span
              v-if="props.pulse && !open && !props.disabled"
              aria-hidden="true"
              class="absolute size-3 rounded-full bg-primary motion-safe:animate-ping"
            />
            <span class="size-3 rounded-full bg-primary" />
          </slot>
        </tact-button>
      </slot>
    </template>
    <slot :close="() => (open = false)">
      <strong class="text-sm text-fg">{{ props.label }}</strong>
      <p
        v-if="props.description"
        class="text-sm text-fg-700"
      >
        {{ props.description }}
      </p>
    </slot>
  </tact-popover>
</template>
