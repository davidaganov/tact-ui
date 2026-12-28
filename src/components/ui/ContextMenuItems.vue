<script setup lang="ts">
import {
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuPortal,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger
} from "reka-ui"
import { Check, ChevronRight } from "@lucide/vue"
import { cn } from "../../lib/cn"
import { checkedItemAttrs } from "../../lib/menuItem"
import type { UiDropdownItem } from "../../types"
import TactIcon from "./TactIcon.vue"

const props = defineProps<{ items: UiDropdownItem[]; panel: string; itemClass: string }>()
const emit = defineEmits<{ select: [value: string] }>()
const select = (value: string) => emit("select", value)
const handleSelect = (event: Event, item: UiDropdownItem) => {
  // Several boxes may be checked before the menu closes
  if (item.selection === "checkbox") event.preventDefault()
  select(item.value)
}
const row = (item: UiDropdownItem) =>
  cn(
    "flex min-h-(--ui-control-h-sm) cursor-pointer items-center gap-2 rounded-[max(0px,calc(var(--ui-dropdown-radius)-4px))] px-(--ui-control-px-sm) text-sm outline-none data-disabled:cursor-not-allowed data-disabled:text-fg-500",
    item.color === "danger"
      ? "text-danger-ink data-highlighted:bg-danger-light"
      : "text-fg data-highlighted:bg-surface-100",
    props.itemClass
  )
</script>
<template>
  <template
    v-for="item in props.items"
    :key="item.value"
  >
    <context-menu-separator
      v-if="item.separatorBefore"
      class="my-1 h-px bg-border-200"
    />
    <context-menu-label
      v-if="item.type === 'label'"
      class="px-2 py-1 text-xs font-medium text-fg-500"
    >
      {{ item.label }}
    </context-menu-label>
    <context-menu-sub v-else-if="item.children?.length">
      <context-menu-sub-trigger
        :disabled="item.disabled"
        :class="row(item)"
      >
        <tact-icon
          v-if="item.icon"
          :icon="item.icon"
          :size="16"
        />
        {{ item.label }}
        <chevron-right
          class="ms-auto rtl:rotate-180"
          :size="14"
          aria-hidden="true"
        />
      </context-menu-sub-trigger>
      <context-menu-portal>
        <context-menu-sub-content
          data-ui-panel="dropdown"
          :class="props.panel"
        >
          <context-menu-items
            :items="item.children"
            :panel="props.panel"
            :item-class="props.itemClass"
            @select="select"
          />
        </context-menu-sub-content>
      </context-menu-portal>
    </context-menu-sub>
    <context-menu-item
      v-else
      v-bind="checkedItemAttrs(item)"
      :disabled="item.disabled"
      :class="row(item)"
      @select="(event) => handleSelect(event, item)"
    >
      <tact-icon
        v-if="item.icon"
        :icon="item.icon"
        :size="16"
      />
      {{ item.label }}
      <check
        v-if="item.checked"
        class="ms-auto"
        :size="14"
        aria-hidden="true"
      />
    </context-menu-item>
  </template>
</template>
