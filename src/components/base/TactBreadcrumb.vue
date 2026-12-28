<script setup lang="ts">
import { ChevronRight } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import type { BreadcrumbItem } from "../../types"
import TactButton from "../ui/TactButton.vue"
import TactIcon from "../ui/TactIcon.vue"

const props = defineProps<{
  items: BreadcrumbItem[]
  testId?: string
}>()

const { messages } = useUiKitConfig()
</script>

<template>
  <nav
    :aria-label="messages.common.breadcrumb"
    class="border-border-200 bg-surface text-body-sm shadow-1 inline-flex max-w-full flex-wrap items-center gap-1 rounded-(--ui-card-radius) border px-3 py-1.5"
    :data-testid="props.testId"
  >
    <template
      v-for="(item, index) in props.items"
      :key="`${item.label}-${index}`"
    >
      <tact-icon
        v-if="index > 0"
        class="text-fg-300 shrink-0 rtl:rotate-180"
        :icon="ChevronRight"
        :size="14"
      />

      <tact-button
        v-if="item.to"
        variant="ghost"
        size="xs"
        class="text-fg-500 hover:text-primary-500 max-w-48 px-1.5"
        :to="item.to"
      >
        <span class="truncate">{{ item.label }}</span>
      </tact-button>

      <span
        v-else
        class="max-w-64 truncate px-1.5"
        :class="
          index === props.items.length - 1 ? 'text-fg font-semibold' : 'text-fg-500 font-medium'
        "
        :aria-current="index === props.items.length - 1 ? 'page' : undefined"
      >
        {{ item.label }}
      </span>
    </template>
  </nav>
</template>
