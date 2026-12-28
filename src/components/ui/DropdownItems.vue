<script setup lang="ts">
import { computed } from "vue"
import {
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from "reka-ui"
import { Check, ChevronRight } from "@lucide/vue"
import type { useUiParts } from "../../composables/useUiParts"
import { checkedItemAttrs } from "../../lib/menuItem"
import type { UiDropdownItem, UiDropdownItemColor } from "../../types"
import TactIcon from "./TactIcon.vue"

// The levels of `TactDropdown`, this component calls itself for the children of an item
const props = defineProps<{
  items: readonly UiDropdownItem[]
  part: ReturnType<typeof useUiParts<"Dropdown">>
  /** The classes of the panel for the next level */
  panel: string
}>()
const emit = defineEmits<{ select: [value: string] }>()
defineSlots<{ "item-icon"?: (props: { item: UiDropdownItem }) => unknown }>()

const showCheckColumn = computed(() => props.items.some((item) => item.checked !== undefined))

const itemClass = (color: UiDropdownItemColor | undefined) =>
  props.part(
    "item",
    "flex cursor-pointer items-center gap-2 rounded-[max(0px,calc(var(--ui-dropdown-radius)-4px))] px-2.5 py-2 text-body-sm outline-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
    color === "danger"
      ? "text-danger-ink data-highlighted:bg-danger-light"
      : "text-fg data-highlighted:bg-surface-200"
  )

const handleSelect = (value: string) => {
  emit("select", value)
}

const selectionComponent = (item: UiDropdownItem) =>
  item.selection === "checkbox" ? DropdownMenuCheckboxItem : DropdownMenuItem

const selectionAttrs = (item: UiDropdownItem) =>
  item.selection === "checkbox" ? { modelValue: Boolean(item.checked) } : checkedItemAttrs(item)
const handleItemSelect = (event: Event, item: UiDropdownItem) => {
  if (item.selection === "checkbox") event.preventDefault()
  handleSelect(item.value)
}
</script>

<template>
  <template
    v-for="item in props.items"
    :key="item.value"
  >
    <dropdown-menu-separator
      v-if="item.separatorBefore"
      :class="props.part('separator', 'bg-border-200 my-1 h-px')"
    />

    <dropdown-menu-label
      v-if="item.type === 'label'"
      :class="
        props.part(
          'label',
          'text-label-sm text-fg-500 px-2.5 py-1.5 font-semibold tracking-wide uppercase'
        )
      "
    >
      {{ item.label }}
    </dropdown-menu-label>

    <dropdown-menu-sub v-else-if="item.children?.length">
      <dropdown-menu-sub-trigger
        :class="itemClass(item.color)"
        :disabled="item.disabled"
      >
        <slot
          name="item-icon"
          :item="item"
        >
          <tact-icon
            v-if="item.icon"
            :icon="item.icon"
            :size="14"
          />
        </slot>
        <span class="min-w-0 flex-1 wrap-anywhere">{{ item.label }}</span>
        <tact-icon
          :icon="ChevronRight"
          :size="14"
          class="text-fg-500 ms-auto rtl:rotate-180"
        />
      </dropdown-menu-sub-trigger>

      <dropdown-menu-portal>
        <dropdown-menu-sub-content
          data-ui-panel="dropdown"
          :side-offset="4"
          :class="props.panel"
          @click.stop
        >
          <dropdown-items
            :items="item.children"
            :part="props.part"
            :panel="props.panel"
            @select="handleSelect"
          >
            <template
              v-if="$slots['item-icon']"
              #item-icon="child"
            >
              <slot
                name="item-icon"
                v-bind="child"
              />
            </template>
          </dropdown-items>
        </dropdown-menu-sub-content>
      </dropdown-menu-portal>
    </dropdown-menu-sub>

    <component
      :is="selectionComponent(item)"
      v-else
      v-bind="selectionAttrs(item)"
      :class="itemClass(item.color)"
      :disabled="item.disabled"
      @select="(event: Event) => handleItemSelect(event, item)"
    >
      <slot
        name="item-icon"
        :item="item"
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
      </slot>
      <span class="min-w-0 flex-1 wrap-anywhere">{{ item.label }}</span>
      <tact-icon
        v-if="item.checked && (item.icon || $slots['item-icon'])"
        :icon="Check"
        :size="14"
        class="text-primary-500 ms-auto"
      />
    </component>
  </template>
</template>
