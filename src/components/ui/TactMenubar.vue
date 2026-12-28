<script setup lang="ts">
import { type ComponentPublicInstance, type HTMLAttributes } from "vue"
import { MenubarContent, MenubarMenu, MenubarPortal, MenubarRoot, MenubarTrigger } from "reka-ui"
import { unrefElement } from "@vueuse/core"
import { cn } from "../../lib/cn"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import type { TactMenubarMenu } from "../../types"
import MenubarItems from "./MenubarItems.vue"

const props = withDefaults(
  defineProps<{
    label: string
    menus: readonly TactMenubarMenu[]
    loop?: boolean
    class?: HTMLAttributes["class"]
  }>(),
  {
    loop: true,
    class: undefined
  }
)

const emit = defineEmits<{
  select: [value: string]
}>()

const triggerRefs = new Map<string, HTMLElement>()
const setTriggerRef = (value: string, el: Element | ComponentPublicInstance | null) => {
  const dom = unrefElement(el as ComponentPublicInstance | HTMLElement | null)
  if (dom instanceof HTMLElement) triggerRefs.set(value, dom)
  else triggerRefs.delete(value)
}

const handleEscapeKeyDown = (menuValue: string) => {
  requestAnimationFrame(() => {
    triggerRefs.get(menuValue)?.focus()
  })
}

const handleValueChange = (value: unknown) => {
  if (value) initFocusModality()
}
</script>

<template>
  <menubar-root
    :aria-label="props.label"
    :loop="props.loop"
    :class="
      cn(
        'border-border-200 bg-surface inline-flex items-center gap-1 rounded-(--ui-button-radius) border p-1',
        props.class
      )
    "
    @update:model-value="handleValueChange"
  >
    <menubar-menu
      v-for="menu in props.menus"
      :key="menu.value"
      :value="menu.value"
    >
      <menubar-trigger
        :ref="(el) => setTriggerRef(menu.value, el)"
        :disabled="menu.disabled"
        class="text-fg hover:bg-surface-200 data-[state=open]:bg-surface-200 focus-visible:ring-primary inline-flex h-(--ui-control-h-sm) cursor-pointer items-center rounded-[max(0px,calc(var(--ui-button-radius)-4px))] px-(--ui-control-px-sm) text-sm font-medium outline-none transition-colors focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {{ menu.label }}
      </menubar-trigger>

      <menubar-portal>
        <menubar-content
          data-ui-panel="dropdown"
          align="start"
          :side-offset="6"
          :collision-padding="12"
          class="border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 z-(--ui-z-dropdown) min-w-44 max-h-(--reka-popper-available-height) overflow-auto rounded-(--ui-dropdown-radius) border p-1 data-[state=closed]:duration-150 data-[state=open]:duration-150"
          @close-auto-focus="preventPointerCloseAutoFocus"
          @escape-key-down="() => handleEscapeKeyDown(menu.value)"
        >
          <menubar-items
            :items="menu.items"
            @select="(value) => emit('select', value)"
            @escape-key-down="() => handleEscapeKeyDown(menu.value)"
          />
        </menubar-content>
      </menubar-portal>
    </menubar-menu>
  </menubar-root>
</template>
