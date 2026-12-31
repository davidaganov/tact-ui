<script setup lang="ts">
import {
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger
} from "reka-ui"
import { ChevronDown } from "@lucide/vue"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"

const props = defineProps<{
  items: readonly { value: string; label: string; content?: string; disabled?: boolean }[]
  multiple?: boolean
  disabled?: boolean
  ui?: UiParts<"Accordion">
}>()
const model = defineModel<string | string[]>()
const part = useUiParts("Accordion", props)
</script>
<template>
  <accordion-root
    v-model="model"
    collapsible
    :type="props.multiple ? 'multiple' : 'single'"
    :disabled="props.disabled"
    :class="
      part(
        'root',
        'divide-border-200 border-border-200 divide-y rounded-(--ui-card-radius) border bg-surface'
      )
    "
  >
    <accordion-item
      v-for="item in props.items"
      :key="item.value"
      :value="item.value"
      :disabled="item.disabled"
      :class="part('item', 'px-(--ui-card-padding)')"
    >
      <accordion-header>
        <accordion-trigger
          :class="
            part(
              'trigger',
              'group flex min-h-(--ui-control-h-md) w-full cursor-pointer items-center justify-between gap-3 rounded-sm py-3.5 text-start text-sm font-medium text-fg focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:text-fg-500'
            )
          "
        >
          <slot
            name="heading"
            :item="item"
          >
            {{ item.label }}
          </slot>
          <chevron-down
            aria-hidden="true"
            :size="16"
            class="text-fg-500 shrink-0 motion-safe:transition-transform group-data-[state=open]:rotate-180"
          />
        </accordion-trigger>
      </accordion-header>
      <accordion-content
        :class="
          part(
            'content',
            'overflow-hidden text-sm leading-relaxed text-fg-700 data-[state=open]:animate-[ui-accordion-down_200ms_var(--ui-ease-out)] data-[state=closed]:animate-[ui-accordion-up_180ms_var(--ui-ease-out)]'
          )
        "
      >
        <div class="pt-0.5 pb-4">
          <slot :item="item">{{ item.content }}</slot>
        </div>
      </accordion-content>
    </accordion-item>
  </accordion-root>
</template>
