<script setup lang="ts">
import { computed } from "vue"
import { ChevronRight } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import type { BreadcrumbItem, BreadcrumbVariant, UiParts } from "../../types"
import TactButton from "../ui/TactButton.vue"
import TactIcon from "../ui/TactIcon.vue"

const props = withDefaults(
  defineProps<{
    items: BreadcrumbItem[]
    variant?: BreadcrumbVariant
    highlightCurrent?: boolean
    ariaLabel?: string
    ui?: UiParts<"Breadcrumb">
    testId?: string
  }>(),
  {
    variant: undefined,
    highlightCurrent: undefined,
    ariaLabel: undefined,
    ui: undefined,
    testId: undefined
  }
)

const { messages, components } = useUiKitConfig()
const part = useUiParts("Breadcrumb", props)
const variant = computed<BreadcrumbVariant>(
  () => props.variant ?? components.value.Breadcrumb?.variant ?? "card"
)
const highlightCurrent = computed(
  () => props.highlightCurrent ?? components.value.Breadcrumb?.highlightCurrent ?? false
)
</script>

<template>
  <nav
    :aria-label="props.ariaLabel ?? messages.common.breadcrumb"
    :class="
      part(
        'root',
        'text-body-sm inline-flex max-w-full flex-wrap items-center',
        variant === 'card'
          ? 'border-border-200 bg-surface shadow-1 gap-1 rounded-(--ui-card-radius) border px-3 py-1.5'
          : 'gap-1.5'
      )
    "
    :data-testid="props.testId"
  >
    <template
      v-for="(item, index) in props.items"
      :key="`${item.label}-${index}`"
    >
      <tact-icon
        v-if="index > 0"
        :class="part('separator', 'text-fg-300 shrink-0 rtl:rotate-180')"
        :icon="ChevronRight"
        :size="14"
      />

      <tact-button
        v-if="item.to && !item.disabled"
        variant="ghost"
        size="xs"
        :class="
          part(
            'link',
            variant === 'card'
              ? 'text-fg-500 hover:text-primary-500 max-w-48 px-1.5'
              : 'text-fg-500 hover:text-fg h-auto min-h-0 max-w-48 px-0 py-0 font-normal hover:bg-transparent'
          )
        "
        :to="item.to"
      >
        <span class="truncate">{{ item.label }}</span>
      </tact-button>

      <span
        v-else-if="index === props.items.length - 1"
        :class="
          part(
            'current',
            'max-w-64 truncate font-semibold',
            variant === 'card' && 'px-1.5',
            highlightCurrent ? 'text-(--ui-primary-500)' : 'text-fg'
          )
        "
        aria-current="page"
      >
        {{ item.label }}
      </span>

      <span
        v-else
        :class="
          part('item', 'text-fg-500 max-w-64 truncate font-medium', variant === 'card' && 'px-1.5')
        "
      >
        {{ item.label }}
      </span>
    </template>
  </nav>
</template>
