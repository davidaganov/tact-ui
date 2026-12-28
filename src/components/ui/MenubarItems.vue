<script setup lang="ts">
import { computed } from "vue"
import {
  MenubarItem,
  MenubarLabel,
  MenubarPortal,
  MenubarSeparator,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger
} from "reka-ui"
import { Check, ChevronRight } from "@lucide/vue"
import { cn } from "../../lib/cn"
import { checkedItemAttrs } from "../../lib/menuItem"
import type { UiDropdownItem, UiDropdownItemColor } from "../../types"
import TactIcon from "./TactIcon.vue"

// The levels of `TactMenubar`, this component calls itself for the children of an item
const props = defineProps<{ items: readonly UiDropdownItem[] }>()
const emit = defineEmits<{ select: [value: string]; "escape-key-down": [] }>()

const showCheckColumn = computed(() => props.items.some((item) => item.checked !== undefined))

const itemClass = (color: UiDropdownItemColor | undefined) =>
  cn(
    "flex cursor-pointer items-center gap-2 rounded-[max(0px,calc(var(--ui-dropdown-radius)-4px))] px-2.5 py-2 text-body-sm outline-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
    color === "danger"
      ? "text-danger-ink data-highlighted:bg-danger-light"
      : "text-fg data-highlighted:bg-surface-200"
  )

const handleItemSelect = (event: Event, item: UiDropdownItem) => {
  if (item.selection === "checkbox") event.preventDefault()
  emit("select", item.value)
}
</script>

<template>
  <template
    v-for="item in props.items"
    :key="item.value"
  >
    <menubar-separator
      v-if="item.separatorBefore"
      class="bg-border-200 my-1 h-px"
    />

    <menubar-label
      v-if="item.type === 'label'"
      class="text-label-sm text-fg-500 px-2.5 py-1.5 font-semibold tracking-wide uppercase"
    >
      {{ item.label }}
    </menubar-label>

    <menubar-sub v-else-if="item.children?.length">
      <menubar-sub-trigger
        :class="itemClass(item.color)"
        :disabled="item.disabled"
      >
        <tact-icon
          v-if="item.icon"
          :icon="item.icon"
          :size="14"
        />
        <span class="flex-1">{{ item.label }}</span>
        <tact-icon
          :icon="ChevronRight"
          :size="14"
          class="text-fg-500 ms-auto rtl:rotate-180"
        />
      </menubar-sub-trigger>

      <menubar-portal>
        <menubar-sub-content
          data-ui-panel="dropdown"
          :side-offset="4"
          class="border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 z-(--ui-z-dropdown) min-w-40 max-h-(--reka-popper-available-height) overflow-auto rounded-(--ui-dropdown-radius) border p-1 data-[state=closed]:duration-150 data-[state=open]:duration-150"
          @escape-key-down="() => emit('escape-key-down')"
        >
          <menubar-items
            :items="item.children"
            @select="(value) => emit('select', value)"
            @escape-key-down="() => emit('escape-key-down')"
          />
        </menubar-sub-content>
      </menubar-portal>
    </menubar-sub>

    <menubar-item
      v-else
      :class="itemClass(item.color)"
      :disabled="item.disabled"
      v-bind="checkedItemAttrs(item)"
      @select="(event) => handleItemSelect(event, item)"
    >
      <tact-icon
        v-if="item.icon"
        :icon="item.icon"
        :size="14"
      />
      <tact-icon
        v-else-if="showCheckColumn"
        :class="item.checked ? 'text-primary-500' : 'opacity-0'"
        :icon="Check"
        :size="14"
      />
      <span class="flex-1">{{ item.label }}</span>
      <tact-icon
        v-if="item.checked && item.icon"
        :icon="Check"
        :size="14"
        class="text-primary-500 ms-auto"
      />
    </menubar-item>
  </template>
</template>
