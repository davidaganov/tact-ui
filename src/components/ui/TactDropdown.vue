<script setup lang="ts">
import { type ComponentPublicInstance, computed, onMounted, onUpdated, ref } from "vue"
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "reka-ui"
import { unrefElement } from "@vueuse/core"
import { Check, MoreVertical } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import { ScrollUnderMenu } from "../../lib/scrollUnderMenu"
import type {
  UiDropdownAlign,
  UiDropdownItem,
  UiDropdownItemColor,
  UiDropdownSize,
  UiParts
} from "../../types"
import TactIcon from "./TactIcon.vue"

const TRIGGER_SIZE_MAP: Record<UiDropdownSize, string> = {
  xs: "h-(--ui-control-h-xs) aspect-square",
  sm: "h-(--ui-control-h-sm) aspect-square",
  md: "h-(--ui-control-h-md) aspect-square",
  lg: "h-(--ui-control-h-lg) aspect-square"
}

const { components, messages } = useUiKitConfig()
const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Dropdown">
    items: UiDropdownItem[]
    disabled?: boolean
    align?: UiDropdownAlign
    size?: UiDropdownSize
    sideOffset?: number
    minWidthClass?: string
    triggerClass?: string
    contentClass?: string
    ariaLabel?: string
    testId?: string
  }>(),
  {
    ui: undefined,
    disabled: false,
    align: undefined,
    size: "md",
    sideOffset: 6,
    minWidthClass: "min-w-40",
    triggerClass: undefined,
    contentClass: "",
    ariaLabel: undefined,
    testId: undefined
  }
)

const resolvedTriggerClass = computed(
  () =>
    props.triggerClass ??
    `inline-flex ${TRIGGER_SIZE_MAP[props.size]} cursor-pointer items-center justify-center rounded-(--ui-button-radius) border border-border-200 bg-surface text-fg-500 transition-colors hover:bg-surface-200 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50`
)

const part = useUiParts("Dropdown", props)
const emit = defineEmits<{
  select: [value: string]
}>()

const triggerRef = ref<ComponentPublicInstance | null>(null)
const slots = defineSlots<{ trigger?: () => unknown }>()
const isTriggerNamed = ref(Boolean(slots.trigger))

// A label would replace the visible text of the trigger, so the generic one is only for icons
const detectTriggerName = () => {
  const trigger = unrefElement(triggerRef)
  isTriggerNamed.value = Boolean(
    trigger?.textContent?.trim() || trigger?.querySelector('[aria-label], img[alt]:not([alt=""])')
  )
}
onMounted(detectTriggerName)
onUpdated(detectTriggerName)

const showCheckColumn = computed(() => props.items.some((item) => item.checked !== undefined))

const itemClass = (color: UiDropdownItemColor | undefined) =>
  part(
    "item",
    "flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-body-sm outline-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
    color === "danger"
      ? "text-danger-ink data-highlighted:bg-danger-light"
      : "text-fg data-highlighted:bg-surface-200"
  )

const handleSelect = (value: string) => {
  emit("select", value)
}

const handleOpenChange = (open: boolean) => {
  if (open) initFocusModality()
}
</script>

<template>
  <dropdown-menu-root @update:open="handleOpenChange">
    <dropdown-menu-trigger
      ref="triggerRef"
      :class="part('trigger', resolvedTriggerClass)"
      :disabled="props.disabled"
      :aria-label="props.ariaLabel ?? (isTriggerNamed ? undefined : messages.common.actions)"
      @click.stop
    >
      <slot name="trigger">
        <tact-icon
          :icon="MoreVertical"
          :size="16"
        />
      </slot>
    </dropdown-menu-trigger>

    <dropdown-menu-portal>
      <dropdown-menu-content
        data-ui-panel="dropdown"
        :data-testid="props.testId"
        :class="
          part(
            'content',
            'border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-(--ui-z-dropdown) overflow-hidden rounded-(--ui-dropdown-radius) border p-1 data-[state=closed]:duration-150 data-[state=open]:duration-150',
            props.minWidthClass,
            props.contentClass
          )
        "
        :align="props.align ?? components.Dropdown?.align ?? 'end'"
        :side-offset="props.sideOffset"
        :avoid-collisions="true"
        :collision-padding="12"
        @close-auto-focus="preventPointerCloseAutoFocus"
        @click.stop
      >
        <scroll-under-menu />
        <template
          v-for="item in props.items"
          :key="item.value"
        >
          <dropdown-menu-separator
            v-if="item.separatorBefore"
            :class="part('separator', 'bg-border-200 my-1 h-px')"
          />

          <dropdown-menu-label
            v-if="item.type === 'label'"
            :class="
              part(
                'label',
                'text-label-sm text-fg-500 px-2.5 py-1.5 font-semibold tracking-wide uppercase'
              )
            "
          >
            {{ item.label }}
          </dropdown-menu-label>

          <dropdown-menu-item
            v-else
            :class="itemClass(item.color)"
            :disabled="item.disabled"
            @select="() => handleSelect(item.value)"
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
            {{ item.label }}
          </dropdown-menu-item>
        </template>
      </dropdown-menu-content>
    </dropdown-menu-portal>
  </dropdown-menu-root>
</template>
