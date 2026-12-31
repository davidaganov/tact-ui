<script setup lang="ts">
import { type ComponentPublicInstance, computed, onMounted, onUpdated, ref } from "vue"
import {
  DropdownMenuContent,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger
} from "reka-ui"
import { unrefElement } from "@vueuse/core"
import { MoreVertical } from "@lucide/vue"
import { useGlassSurface } from "../../composables/useLiquidGlass"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import { ScrollUnderMenu } from "../../lib/scrollUnderMenu"
import type { UiDropdownAlign, UiDropdownItem, UiDropdownSize, UiParts } from "../../types"
import DropdownItems from "./DropdownItems.vue"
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
    modal?: boolean
    triggerAsChild?: boolean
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
    modal: true,
    triggerAsChild: false,
    minWidthClass: "min-w-40",
    triggerClass: undefined,
    contentClass: "",
    ariaLabel: undefined,
    testId: undefined
  }
)

const open = defineModel<boolean>("open")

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
const slots = defineSlots<{
  trigger?: () => unknown
  "item-icon"?: (props: { item: UiDropdownItem }) => unknown
}>()
const isTriggerNamed = ref(Boolean(slots.trigger))

// A label would replace the visible text of the trigger, so the generic one is only for icons
const detectTriggerName = () => {
  const trigger = unrefElement(triggerRef)
  isTriggerNamed.value = Boolean(
    trigger?.textContent?.trim() ||
    (trigger instanceof Element && trigger.querySelector('[aria-label], img[alt]:not([alt=""])'))
  )
}
onMounted(detectTriggerName)
onUpdated(detectTriggerName)

const subPanelClass = computed(() =>
  part(
    "content",
    "border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 z-(--ui-z-dropdown) max-h-(--reka-popper-available-height) overflow-auto rounded-(--ui-dropdown-radius) border p-1 data-[state=closed]:duration-150 data-[state=open]:duration-150",
    props.minWidthClass,
    props.contentClass
  )
)

const handleSelect = (value: string) => {
  emit("select", value)
}

const handleOpenChange = (isOpen: boolean) => {
  if (isOpen) initFocusModality()
}
const { surface, glassStyle } = useGlassSurface()
</script>

<template>
  <dropdown-menu-root
    v-model:open="open"
    :modal="props.modal"
    @update:open="handleOpenChange"
  >
    <dropdown-menu-trigger
      ref="triggerRef"
      :as-child="props.triggerAsChild"
      :class="props.triggerAsChild ? undefined : part('trigger', resolvedTriggerClass)"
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
        as-child
        data-ui-panel="dropdown"
        :data-testid="props.testId"
        :class="
          part(
            'content',
            'border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-(--ui-z-dropdown) max-h-(--reka-popper-available-height) overflow-auto rounded-(--ui-dropdown-radius) border p-1 data-[state=closed]:duration-150 data-[state=open]:duration-150',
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
        <div
          ref="surface"
          :style="glassStyle"
        >
          <scroll-under-menu />
          <dropdown-items
            :items="props.items"
            :part="part"
            :panel="subPanelClass"
            @select="handleSelect"
          >
            <template
              v-if="$slots['item-icon']"
              #item-icon="{ item }"
            >
              <slot
                name="item-icon"
                :item="item"
              />
            </template>
          </dropdown-items>
        </div>
      </dropdown-menu-content>
    </dropdown-menu-portal>
  </dropdown-menu-root>
</template>
