<script setup lang="ts">
import { type Component, computed, type HTMLAttributes, nextTick, ref, useAttrs, useId } from "vue"
import {
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectViewport
} from "reka-ui"
import { Check, ChevronDown, Search, X } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { cn } from "../../lib/cn"
import type { UiSelectOption, UiSelectSize } from "../../types"
import UiIcon from "./UiIcon.vue"

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    label?: string
    hideLabel?: boolean
    error?: string
    id?: string
    options: UiSelectOption[]
    placeholder?: string
    selectedLabel?: string
    searchPlaceholder?: string
    searchable?: boolean
    width?: string
    minWidth?: string
    disabled?: boolean
    size?: UiSelectSize
    triggerClass?: HTMLAttributes["class"]
    prependIcon?: Component
    testId?: string
    portalTarget?: HTMLElement
  }>(),
  {
    label: undefined,
    hideLabel: false,
    error: undefined,
    id: undefined,
    placeholder: undefined,
    selectedLabel: undefined,
    searchPlaceholder: undefined,
    searchable: false,
    minWidth: "160px",
    width: "w-fit",
    disabled: false,
    size: "md",
    triggerClass: undefined,
    prependIcon: undefined,
    testId: undefined,
    portalTarget: undefined
  }
)

const emit = defineEmits<{ closeAutoFocus: [event: Event] }>()

const model = defineModel<string>({ default: "" })
const isOpen = defineModel<boolean>("open", { default: false })

const attrs = useAttrs()
const generatedId = useId()
const resolvedId = computed(() => props.id ?? generatedId)
const field = ref<HTMLElement | null>(null)
const resolvedPortalTarget = computed(
  () => props.portalTarget ?? field.value?.closest<HTMLElement>("[role=dialog]") ?? undefined
)
const { messages } = useUiKitConfig()
const searchQuery = ref("")
const searchInputRef = ref<HTMLInputElement | null>(null)
const optionsRef = ref<HTMLElement | null>(null)

const selectedOption = computed(() => props.options.find((o) => o.value === model.value))

const currentLabel = computed(
  () =>
    selectedOption.value?.label ??
    (model.value ? props.selectedLabel : undefined) ??
    props.placeholder ??
    props.label ??
    messages.value.common.select
)

const resolvedSearchPlaceholder = computed(
  () => props.searchPlaceholder ?? messages.value.common.search
)

const filteredOptions = computed(() => {
  if (!props.searchable || !searchQuery.value.trim()) return props.options
  const q = searchQuery.value.trim().toLowerCase()
  return props.options.filter(
    (opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q)
  )
})

const sizeClasses = computed(() => {
  switch (props.size) {
    case "sm":
      return "h-8 px-2.5 text-xs"
    case "lg":
      return "h-10 px-3.5 text-sm"
    case "md":
    default:
      return "h-9 px-3 text-body-md"
  }
})

const iconSize = computed(() => (props.size === "sm" ? 12 : 14))

const triggerClasses = computed(() => {
  return cn(
    "flex cursor-pointer items-center justify-between gap-2 rounded-sm border border-border-200 bg-surface outline-none transition-colors duration-fast focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50 text-fg",
    sizeClasses.value,
    props.width,
    props.triggerClass,
    props.error && "border-danger",
    attrs.class
  )
})

const triggerAttrs = computed(() => {
  const { class: _class, ...rest } = attrs
  return rest
})

const handleCloseAutoFocus = (event: Event) => emit("closeAutoFocus", event)

const handleOpenChange = (open: boolean) => {
  isOpen.value = open
  searchQuery.value = ""
  if (open && props.searchable) {
    nextTick(() => {
      searchInputRef.value?.focus()
    })
  }
}

const handleClearSearch = (event: MouseEvent) => {
  event.stopPropagation()
  searchQuery.value = ""
  searchInputRef.value?.focus()
}

const handleSearchKeydown = (event: KeyboardEvent) => {
  if (event.key === "Escape") {
    isOpen.value = false
  } else if (event.key === "ArrowDown") {
    event.preventDefault()
    optionsRef.value?.querySelector<HTMLElement>('[role="option"]')?.focus()
  } else if (event.key === "Enter") {
    event.preventDefault()
    const firstOption = filteredOptions.value[0]
    if (firstOption) {
      model.value = firstOption.value
      isOpen.value = false
    }
  }
}
</script>

<template>
  <div
    ref="field"
    class="grid min-w-0 gap-1.5"
  >
    <label
      v-if="props.label"
      :for="resolvedId"
      :class="props.hideLabel ? 'sr-only' : 'text-fg-500 truncate text-sm font-medium'"
    >
      {{ props.label }}
    </label>
    <select-root
      v-model="model"
      :open="isOpen"
      :disabled="props.disabled"
      @update:open="handleOpenChange"
    >
      <select-trigger
        v-bind="triggerAttrs"
        :id="resolvedId"
        :aria-invalid="Boolean(props.error) || undefined"
        :aria-describedby="props.error ? `${resolvedId}-error` : undefined"
        :class="triggerClasses"
        :disabled="props.disabled"
      >
        <span
          class="flex min-w-0 items-center gap-2 truncate"
          :class="{ 'text-fg-400': !model }"
        >
          <ui-icon
            v-if="props.prependIcon"
            class="text-fg-500 shrink-0"
            :icon="props.prependIcon"
            :size="16"
          />
          <img
            v-if="selectedOption?.avatarUrl"
            alt=""
            class="size-4 shrink-0 rounded-full object-cover"
            :src="selectedOption.avatarUrl"
          />
          <span class="truncate">{{ currentLabel }}</span>
        </span>
        <ui-icon
          class="text-fg-500 shrink-0"
          :icon="ChevronDown"
          :size="iconSize"
        />
      </select-trigger>

      <select-portal :to="resolvedPortalTarget">
        <select-content
          position="popper"
          class="border-border-200 bg-surface text-fg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-70 max-h-60 min-w-(--reka-select-trigger-width) overflow-hidden rounded-sm border shadow-md"
          :data-testid="props.testId"
          :side-offset="4"
          :body-lock="false"
          @close-auto-focus="handleCloseAutoFocus"
        >
          <div
            v-if="props.searchable"
            class="border-border-100 bg-surface sticky top-0 z-10 border-b p-1.5"
          >
            <div class="relative flex items-center">
              <ui-icon
                class="text-fg-400 pointer-events-none absolute left-2"
                :icon="Search"
                :size="13"
              />
              <input
                ref="searchInputRef"
                v-model="searchQuery"
                type="text"
                class="border-border-200 bg-surface-50 text-fg placeholder:text-fg-400 focus:border-primary focus:bg-surface focus:ring-primary/20 h-7.5 w-full rounded border pr-6 pl-7 text-xs focus:ring-1 focus:outline-none"
                :placeholder="resolvedSearchPlaceholder"
                @pointerdown.stop
                @keydown.stop="handleSearchKeydown"
              />
              <button
                v-if="searchQuery"
                type="button"
                class="text-fg-400 hover:bg-surface-200 hover:text-fg absolute right-1.5 flex h-4 w-4 cursor-pointer items-center justify-center rounded"
                @click="handleClearSearch"
              >
                <ui-icon
                  :icon="X"
                  :size="12"
                />
              </button>
            </div>
          </div>

          <select-viewport class="p-1">
            <div
              v-if="filteredOptions.length > 0"
              ref="optionsRef"
            >
              <select-item
                v-for="opt in filteredOptions"
                :key="opt.value"
                class="text-body-md focus:bg-primary-100 focus:text-fg relative flex w-full cursor-pointer items-center rounded-sm py-1.5 pr-8 pl-2.5 outline-none select-none data-checked:font-semibold data-disabled:pointer-events-none data-disabled:opacity-50"
                :value="opt.value"
                :data-testid="opt.testId"
              >
                <select-item-text>
                  <span class="flex items-center gap-2 truncate">
                    <img
                      v-if="opt.avatarUrl"
                      alt=""
                      class="size-4 shrink-0 rounded-full object-cover"
                      :src="opt.avatarUrl"
                    />
                    <span class="truncate">{{ opt.label }}</span>
                  </span>
                </select-item-text>
                <span
                  class="absolute top-1/2 right-2.5 flex h-3.5 w-3.5 -translate-y-1/2 items-center justify-center"
                >
                  <select-item-indicator>
                    <ui-icon
                      :icon="Check"
                      :size="14"
                    />
                  </select-item-indicator>
                </span>
              </select-item>
            </div>
            <div
              v-else
              class="text-fg-400 py-4 text-center text-xs"
            >
              {{ messages.common.noResults }}
            </div>
          </select-viewport>
        </select-content>
      </select-portal>
    </select-root>
    <p
      v-if="props.error"
      :id="`${resolvedId}-error`"
      class="text-danger text-xs"
    >
      {{ props.error }}
    </p>
  </div>
</template>
