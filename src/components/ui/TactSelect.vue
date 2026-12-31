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
import { useFieldError } from "../../composables/useFieldError"
import { useFormControl } from "../../composables/useFormControl"
import { useGlassSurface } from "../../composables/useLiquidGlass"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import type { SelectVariant, UiParts, UiSelectOption, UiSelectSize } from "../../types"
import TactIcon from "./TactIcon.vue"

defineOptions({ inheritAttrs: false })

// Reka UI reserves "" for "nothing selected" and throws on such an item
const EMPTY_VALUE = "__ui-select-empty__"
const toItemValue = (value: string) => (value === "" ? EMPTY_VALUE : value)

const { components } = useUiKitConfig()
const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Select">
    label?: string
    hideLabel?: boolean
    error?: string
    id?: string
    options: UiSelectOption[]
    placeholder?: string
    selectedLabel?: string
    compactLabel?: string
    searchPlaceholder?: string
    searchable?: boolean
    width?: string
    minWidth?: string
    disabled?: boolean
    size?: UiSelectSize
    variant?: SelectVariant
    rounded?: "default" | "pill"
    triggerClass?: HTMLAttributes["class"]
    prependIcon?: Component
    testId?: string
    portalTarget?: HTMLElement
  }>(),
  {
    ui: undefined,
    label: undefined,
    hideLabel: false,
    error: undefined,
    id: undefined,
    placeholder: undefined,
    selectedLabel: undefined,
    compactLabel: undefined,
    searchPlaceholder: undefined,
    searchable: false,
    minWidth: "160px",
    width: undefined,
    disabled: false,
    size: undefined,
    variant: undefined,
    rounded: "default",
    triggerClass: undefined,
    prependIcon: undefined,
    testId: undefined,
    portalTarget: undefined
  }
)
const part = useUiParts("Select", props)
const fieldSize = computed(() => props.size ?? components.value.Select?.size ?? "md")
const fieldVariant = computed<SelectVariant>(
  () => props.variant ?? components.value.Select?.variant ?? "outlined"
)
const resolvedWidth = computed(() => props.width ?? components.value.Select?.width ?? "w-fit")
const isFullWidth = computed(
  () =>
    resolvedWidth.value === "w-full" ||
    (typeof attrs.class === "string" && /\bw-full\b/.test(attrs.class))
)

const emit = defineEmits<{ closeAutoFocus: [event: Event] }>()

const model = defineModel<string>({ default: "" })
const isOpen = defineModel<boolean>("open", { default: false })

const attrs = useAttrs()
const generatedId = useId()
const { controlId, labelId, fieldAttrs } = useFormControl(model, { id: () => props.id })
const resolvedId = computed(() => controlId.value ?? generatedId)
const { errorId, errorAttrs, isInvalid } = useFieldError(
  resolvedId,
  () => props.error,
  () => fieldAttrs.value["aria-describedby"]
)
const { messages } = useUiKitConfig()
const searchQuery = ref("")
const searchInputRef = ref<HTMLInputElement | null>(null)
const optionsRef = ref<HTMLElement | null>(null)

const selectedOption = computed(() => props.options.find((o) => o.value === model.value))
const selectModel = computed({
  get: () => (selectedOption.value ? toItemValue(selectedOption.value.value) : model.value),
  set: (value) => {
    model.value = value === EMPTY_VALUE ? "" : value
  }
})

const currentLabel = computed(
  () =>
    (selectedOption.value && props.compactLabel) ||
    selectedOption.value?.label ||
    (model.value ? props.selectedLabel : undefined) ||
    props.placeholder ||
    props.label ||
    messages.value.common.select
)

const resolvedSearchPlaceholder = computed(
  () => props.searchPlaceholder ?? messages.value.common.search
)

// With a search field inside, the popup is a dialog that contains a listbox. Reka UI always sets
// `role="listbox"` on its content, so the template passes its own element through `as-child`.
const listLabel = computed(() => props.label ?? props.placeholder ?? messages.value.common.select)

const filteredOptions = computed(() => {
  if (!props.searchable || !searchQuery.value.trim()) return props.options
  const q = searchQuery.value.trim().toLowerCase()
  return props.options.filter(
    (opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q)
  )
})

const sizeClasses = computed(() => {
  switch (fieldSize.value) {
    case "sm":
      return "h-(--ui-button-height-sm) px-2.5 text-xs"
    case "lg":
      return "h-(--ui-button-height-lg) px-3.5 text-sm"
    case "md":
    default:
      return "h-(--ui-button-height-md) px-3 text-body-md"
  }
})

const iconSize = computed(() => (fieldSize.value === "sm" ? 12 : 14))

const variantClasses = computed(() => {
  switch (fieldVariant.value) {
    case "filled":
      return "border border-transparent bg-surface-200 hover:bg-surface-100"
    case "ghost":
      return "border border-transparent bg-transparent hover:bg-surface-hover"
    case "outlined":
    default:
      return "border border-(--ui-field-border) bg-(--ui-field-bg) hover:border-border-300"
  }
})

const triggerClasses = computed(() => {
  return cn(
    "flex min-w-0 max-w-full overflow-hidden cursor-pointer items-center justify-between gap-2 outline-none transition-colors duration-fast data-[state=open]:border-primary data-[state=open]:ring-2 data-[state=open]:ring-primary/20 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50 text-fg",
    props.rounded === "pill" ? "rounded-full" : "rounded-(--ui-input-radius)",
    variantClasses.value,
    sizeClasses.value,
    resolvedWidth.value,
    part("trigger"),
    props.triggerClass,
    isInvalid.value && "border-danger bg-danger-light",
    attrs.class
  )
})

const triggerAttrs = computed(() => {
  const { class: _class, ...rest } = attrs
  // The shown value is not a name. An app that gives an id has a label of its own.
  const isNamed =
    props.label || props.id || labelId.value || rest["aria-labelledby"] || rest["title"]
  return isNamed ? rest : { "aria-label": listLabel.value, ...rest }
})

const handleCloseAutoFocus = (event: Event) => {
  emit("closeAutoFocus", event)
  preventPointerCloseAutoFocus(event)
}

const handleOpenChange = (open: boolean) => {
  initFocusModality()
  isOpen.value = open
  searchQuery.value = ""
  if (open && props.searchable) {
    nextTick(() => {
      searchInputRef.value?.focus()
    })
  }
}

// Reka UI focuses the hovered option, which would take the focus from the search field mid-word
const handleOptionPointerMove = (event: PointerEvent) => {
  if (props.searchable) event.preventDefault()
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
  } else if (event.key === "Enter" && !event.isComposing) {
    event.preventDefault()
    const firstOption = filteredOptions.value[0]
    if (firstOption) {
      model.value = firstOption.value
      isOpen.value = false
    }
  }
}
const { surface, glassStyle } = useGlassSurface()
</script>

<template>
  <div
    :class="
      part('root', 'flex min-w-0 flex-col gap-1.5', isFullWidth ? 'w-full' : 'w-fit max-w-full')
    "
  >
    <label
      v-if="props.label"
      :for="resolvedId"
      :class="
        part('label', props.hideLabel ? 'sr-only' : 'text-fg-700 truncate text-body-sm font-medium')
      "
    >
      {{ props.label }}
    </label>
    <select-root
      v-model="selectModel"
      :open="isOpen"
      :disabled="props.disabled"
      @update:open="handleOpenChange"
    >
      <!-- An own button: Reka UI sets `aria-required` itself, and `required` would add a hidden field
        that keeps the browser from sending the form -->
      <select-trigger
        as-child
        :disabled="props.disabled"
      >
        <button
          v-bind="{ ...triggerAttrs, ...fieldAttrs, ...errorAttrs }"
          :id="resolvedId"
          type="button"
          :aria-haspopup="props.searchable ? 'dialog' : undefined"
          :data-ui-field="fieldVariant"
          :class="triggerClasses"
          :disabled="props.disabled"
        >
          <span
            class="flex min-w-0 flex-1 items-center gap-2 overflow-hidden"
            :class="{ 'text-fg-500': !model && !selectedOption }"
          >
            <slot name="prepend">
              <tact-icon
                v-if="props.prependIcon"
                class="text-fg-500 shrink-0"
                :icon="props.prependIcon"
                :size="16"
              />
            </slot>
            <img
              v-if="selectedOption?.avatarUrl"
              alt=""
              class="size-4 shrink-0 rounded-(--ui-avatar-radius) object-cover"
              :src="selectedOption.avatarUrl"
            />
            <span class="min-w-0 truncate">{{ currentLabel }}</span>
          </span>
          <tact-icon
            class="text-fg-500 shrink-0 transition-transform"
            :class="{ 'rotate-180': isOpen }"
            :icon="ChevronDown"
            :size="iconSize"
          />
        </button>
      </select-trigger>

      <select-portal :to="props.portalTarget">
        <select-content
          as-child
          position="popper"
          :side-offset="6"
          :collision-padding="10"
          :body-lock="false"
          @close-auto-focus="handleCloseAutoFocus"
        >
          <div
            ref="surface"
            data-ui-panel="dropdown"
            :role="props.searchable ? 'dialog' : 'listbox'"
            :aria-label="props.searchable ? listLabel : undefined"
            :class="
              part(
                'content',
                'border-border-200 bg-surface text-fg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-(--ui-z-popover) max-h-[min(18rem,var(--reka-select-content-available-height))] overflow-hidden rounded-(--ui-dropdown-radius) border shadow-3'
              )
            "
            :style="{
              ...glassStyle,
              minWidth: `min(max(var(--reka-select-trigger-width), ${props.minWidth}), var(--reka-select-content-available-width, calc(100dvw - 1.5rem)))`
            }"
            :data-testid="props.testId"
          >
            <div
              v-if="props.searchable"
              class="border-border-100 bg-surface sticky top-0 z-10 border-b p-1.5"
            >
              <div class="relative flex items-center">
                <tact-icon
                  class="text-fg-400 pointer-events-none absolute start-2"
                  :icon="Search"
                  :size="13"
                />
                <input
                  ref="searchInputRef"
                  v-model="searchQuery"
                  type="text"
                  class="ios-field-text border-border-200 bg-surface-50 text-fg placeholder:text-fg-500 focus:border-primary focus:bg-surface focus:ring-primary h-(--ui-control-h-xs) w-full rounded-(--ui-input-radius) border pe-6 ps-7 text-xs focus:ring-1 focus:outline-none"
                  :aria-label="resolvedSearchPlaceholder"
                  :placeholder="resolvedSearchPlaceholder"
                  @pointerdown.stop
                  @keydown.stop="handleSearchKeydown"
                />
                <button
                  v-if="searchQuery"
                  type="button"
                  class="text-fg-500 hover:bg-surface-200 hover:text-fg absolute end-1 flex size-(--ui-control-h-xxs) cursor-pointer items-center justify-center rounded-xs focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                  :aria-label="messages.common.clear"
                  @click="handleClearSearch"
                >
                  <tact-icon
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
                class="flex flex-col gap-0.5"
                :role="props.searchable ? 'listbox' : undefined"
                :aria-label="props.searchable ? listLabel : undefined"
              >
                <select-item
                  v-for="opt in filteredOptions"
                  :key="opt.value"
                  :class="
                    part(
                      'option',
                      'text-body-md focus:bg-surface-hover focus:text-fg focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset relative flex w-full cursor-pointer items-center rounded-[max(0px,calc(var(--ui-dropdown-radius)-4px))] py-2 pe-8 ps-2.5 outline-none select-none data-[state=checked]:font-semibold data-[state=checked]:bg-surface-100 data-[state=checked]:text-fg data-[highlighted]:bg-surface-hover hover:bg-surface-hover data-disabled:pointer-events-none data-disabled:opacity-50'
                    )
                  "
                  :value="toItemValue(opt.value)"
                  :data-testid="opt.testId"
                  @pointermove="handleOptionPointerMove"
                >
                  <select-item-text class="block min-w-0 flex-1 overflow-hidden">
                    <span class="flex min-w-0 items-center gap-2">
                      <img
                        v-if="opt.avatarUrl"
                        alt=""
                        class="size-4 shrink-0 rounded-(--ui-avatar-radius) object-cover"
                        :src="opt.avatarUrl"
                      />
                      <span
                        class="min-w-0 truncate"
                        :title="opt.label"
                      >
                        {{ opt.label }}
                      </span>
                    </span>
                  </select-item-text>
                  <span
                    :class="
                      part(
                        'indicator',
                        'absolute top-1/2 end-2.5 flex h-3.5 w-3.5 -translate-y-1/2 items-center justify-center'
                      )
                    "
                  >
                    <select-item-indicator>
                      <tact-icon
                        :icon="Check"
                        :size="14"
                      />
                    </select-item-indicator>
                  </span>
                </select-item>
              </div>
              <div
                v-else
                class="text-fg-500 py-4 text-center text-xs"
                role="status"
              >
                {{ messages.common.noResults }}
              </div>
            </select-viewport>
          </div>
        </select-content>
      </select-portal>
    </select-root>
    <p
      v-if="props.error"
      :id="errorId"
      :class="part('error', 'text-danger-ink text-xs')"
    >
      {{ props.error }}
    </p>
  </div>
</template>
