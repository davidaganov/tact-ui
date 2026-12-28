<script setup lang="ts">
import { ListboxContent, ListboxItem, ListboxItemIndicator, ListboxRoot } from "reka-ui"
import { Check } from "@lucide/vue"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"
import TactScrollBlock from "./TactScrollBlock.vue"

const props = defineProps<{
  options: readonly { label: string; value: string; disabled?: boolean }[]
  label: string
  disabled?: boolean
  multiple?: boolean
  ui?: UiParts<"Listbox">
}>()
const model = defineModel<string | string[]>()
const { controlId, fieldAttrs } = useFormControl(model)
const part = useUiParts("Listbox", props)
const { messages } = useUiKitConfig()
</script>
<template>
  <listbox-root
    v-model="model"
    :multiple="props.multiple"
    :disabled="props.disabled"
    selection-behavior="toggle"
    :class="
      part(
        'root',
        'min-w-0 overflow-hidden rounded-(--ui-card-radius) border border-border-200 bg-surface p-1 text-sm text-fg'
      )
    "
  >
    <tact-scroll-block class="max-h-64">
      <listbox-content
        v-bind="fieldAttrs"
        :id="controlId"
        :aria-label="props.label"
        class="space-y-1"
      >
        <listbox-item
          v-for="option in props.options"
          :key="option.value"
          :value="option.value"
          :disabled="option.disabled"
          :class="
            part(
              'item',
              'flex min-h-(--ui-control-h-sm) cursor-pointer items-center justify-between gap-2 rounded-[max(0px,calc(var(--ui-card-radius)-4px))] px-(--ui-control-px-sm) transition-colors data-highlighted:bg-surface-100 data-[state=checked]:bg-primary-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary data-disabled:cursor-not-allowed data-disabled:text-fg-500'
            )
          "
        >
          <slot :option="option">
            <span class="truncate">{{ option.label }}</span>
          </slot>
          <listbox-item-indicator>
            <check
              :size="16"
              aria-hidden="true"
            />
          </listbox-item-indicator>
        </listbox-item>
      </listbox-content>
      <p
        v-if="!props.options.length"
        role="status"
        class="p-2 text-fg-500"
      >
        {{ messages.common.noResults }}
      </p>
    </tact-scroll-block>
  </listbox-root>
</template>
