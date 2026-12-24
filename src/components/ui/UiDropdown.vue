<script setup lang="ts">
import { computed } from "vue"
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "reka-ui"
import { Check, MoreVertical } from "@lucide/vue"
import { cn } from "../../lib/cn"
import type { UiDropdownAlign, UiDropdownItem, UiDropdownItemVariant } from "../../types"
import UiIcon from "./UiIcon.vue"

const props = withDefaults(
  defineProps<{
    items: UiDropdownItem[]
    disabled?: boolean
    align?: UiDropdownAlign
    sideOffset?: number
    minWidthClass?: string
    triggerClass?: string
    contentClass?: string
    testId?: string
  }>(),
  {
    disabled: false,
    align: "end",
    sideOffset: 6,
    minWidthClass: "min-w-40",
    triggerClass:
      "inline-flex size-9 items-center justify-center rounded-md border border-border-200 bg-surface text-fg-500 transition-colors hover:bg-surface-200 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50",
    contentClass: "",
    testId: undefined
  }
)

const emit = defineEmits<{
  select: [value: string]
}>()

const showCheckColumn = computed(() => props.items.some((item) => item.checked !== undefined))

const itemClass = (variant: UiDropdownItemVariant | undefined) =>
  cn(
    "flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-body-sm outline-none data-disabled:pointer-events-none data-disabled:opacity-50",
    variant === "danger"
      ? "text-danger data-highlighted:bg-danger-light"
      : "text-fg data-highlighted:bg-surface-200"
  )

const handleSelect = (value: string) => {
  emit("select", value)
}
</script>

<template>
  <dropdown-menu-root>
    <dropdown-menu-trigger
      :class="props.triggerClass"
      :disabled="props.disabled"
      @click.stop
    >
      <slot name="trigger">
        <ui-icon
          :icon="MoreVertical"
          :size="16"
        />
      </slot>
    </dropdown-menu-trigger>

    <dropdown-menu-portal>
      <dropdown-menu-content
        :data-testid="props.testId"
        :class="
          cn(
            'border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-50 overflow-hidden rounded-lg border p-1 data-[state=closed]:duration-150 data-[state=open]:duration-150',
            props.minWidthClass,
            props.contentClass
          )
        "
        :align="props.align"
        :side-offset="props.sideOffset"
        :avoid-collisions="true"
        :collision-padding="12"
        :body-lock="false"
        @click.stop
      >
        <template
          v-for="item in props.items"
          :key="item.value"
        >
          <dropdown-menu-separator
            v-if="item.separatorBefore"
            class="bg-border-200 my-1 h-px"
          />

          <dropdown-menu-label
            v-if="item.type === 'label'"
            class="text-label-sm text-fg-400 px-2.5 py-1.5 font-semibold tracking-wide uppercase"
          >
            {{ item.label }}
          </dropdown-menu-label>

          <dropdown-menu-item
            v-else
            :class="itemClass(item.variant)"
            :disabled="item.disabled"
            @select="() => handleSelect(item.value)"
          >
            <ui-icon
              v-if="item.icon"
              :icon="item.icon"
              :size="14"
            />
            <ui-icon
              v-else-if="showCheckColumn"
              :class="item.checked ? 'text-primary-500' : 'opacity-0'"
              :icon="Check"
              :size="14"
            />
            {{ item.label }}
          </dropdown-menu-item>
        </template>
      </dropdown-menu-content>
    </dropdown-menu-portal>
  </dropdown-menu-root>
</template>
