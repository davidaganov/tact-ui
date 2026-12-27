<script setup lang="ts">
import { type ComponentPublicInstance, type HTMLAttributes } from "vue"
import {
  MenubarContent,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarPortal,
  MenubarRoot,
  MenubarSeparator,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger
} from "reka-ui"
import { unrefElement } from "@vueuse/core"
import { Check, ChevronRight } from "@lucide/vue"
import { cn } from "../../lib/cn"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import type { TactMenubarMenu, UiDropdownItem, UiDropdownItemColor } from "../../types"
import TactIcon from "./TactIcon.vue"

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

const itemClass = (color: UiDropdownItemColor | undefined) =>
  cn(
    "flex cursor-pointer items-center gap-2 rounded-[max(0px,calc(var(--ui-dropdown-radius)-4px))] px-2.5 py-2 text-body-sm outline-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
    color === "danger"
      ? "text-danger-ink data-highlighted:bg-danger-light"
      : "text-fg data-highlighted:bg-surface-200"
  )

const selectionAttrs = (item: UiDropdownItem) =>
  item.selection ? { role: "menuitem" + item.selection, "aria-checked": Boolean(item.checked) } : {}

const handleItemSelect = (event: Event, item: UiDropdownItem) => {
  if (item.selection === "checkbox") event.preventDefault()
  emit("select", item.value)
}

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
          <template
            v-for="item in menu.items"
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
                  class="text-fg-500 ml-auto"
                />
              </menubar-sub-trigger>

              <menubar-portal>
                <menubar-sub-content
                  data-ui-panel="dropdown"
                  :side-offset="4"
                  class="border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 z-(--ui-z-dropdown) min-w-40 max-h-(--reka-popper-available-height) overflow-auto rounded-(--ui-dropdown-radius) border p-1 data-[state=closed]:duration-150 data-[state=open]:duration-150"
                  @escape-key-down="() => handleEscapeKeyDown(menu.value)"
                >
                  <template
                    v-for="child in item.children"
                    :key="child.value"
                  >
                    <menubar-separator
                      v-if="child.separatorBefore"
                      class="bg-border-200 my-1 h-px"
                    />
                    <menubar-item
                      :class="itemClass(child.color)"
                      :disabled="child.disabled"
                      v-bind="selectionAttrs(child)"
                      @select="(event) => handleItemSelect(event, child)"
                    >
                      <tact-icon
                        v-if="child.checked"
                        :icon="Check"
                        :size="14"
                        class="text-primary-500"
                      />
                      <span class="flex-1">{{ child.label }}</span>
                    </menubar-item>
                  </template>
                </menubar-sub-content>
              </menubar-portal>
            </menubar-sub>

            <menubar-item
              v-else
              :class="itemClass(item.color)"
              :disabled="item.disabled"
              v-bind="selectionAttrs(item)"
              @select="(event) => handleItemSelect(event, item)"
            >
              <tact-icon
                v-if="item.icon"
                :icon="item.icon"
                :size="14"
              />
              <tact-icon
                v-else-if="item.checked"
                :icon="Check"
                :size="14"
                class="text-primary-500"
              />
              <span class="flex-1">{{ item.label }}</span>
            </menubar-item>
          </template>
        </menubar-content>
      </menubar-portal>
    </menubar-menu>
  </menubar-root>
</template>
