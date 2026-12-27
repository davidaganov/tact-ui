<script setup lang="ts">
import { computed, provide, ref, useId } from "vue"
import { PopoverAnchor, PopoverRoot, PopoverTrigger } from "reka-ui"
import { ChevronDown, Loader2, X } from "@lucide/vue"
import { useFieldError } from "../../composables/useFieldError"
import { fieldKey, useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import type { UiParts } from "../../types"
import type { SearchSelectOption } from "../../types"
import TactIcon from "./TactIcon.vue"
import TactSearchSelectDropdown from "./TactSearchSelectDropdown.vue"

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"SearchSelect">
    options: SearchSelectOption[]
    id?: string
    label?: string
    placeholder?: string
    searchPlaceholder?: string
    selectedLabel?: string
    disabled?: boolean
    loading?: boolean
    serverFilter?: boolean
    error?: string
    allowCustom?: boolean
    testId?: string
    portalTarget?: HTMLElement
    clearable?: boolean
  }>(),
  {
    ui: undefined,
    id: undefined,
    label: undefined,
    placeholder: undefined,
    searchPlaceholder: undefined,
    selectedLabel: undefined,
    disabled: false,
    loading: false,
    serverFilter: false,
    error: undefined,
    allowCustom: false,
    testId: undefined,
    portalTarget: undefined,
    clearable: true
  }
)
const part = useUiParts("SearchSelect", props)

// The popup's search query must not replace the selected value of a surrounding field.
provide(fieldKey, null)
const selectedValues = defineModel<string[]>("selectedValues")
const multiple = computed(() => selectedValues.value !== undefined)
const model = defineModel<string>({ default: "" })

const emit = defineEmits<{
  select: [option: SearchSelectOption]
  search: [query: string]
  clear: []
}>()

const { messages } = useUiKitConfig()
const generatedId = useId()
const isOpen = ref(false)
const triggerRef = ref<HTMLButtonElement | null>(null)

const fieldValue = computed<string | string[]>({
  get: () => selectedValues.value ?? model.value,
  set: (value) => {
    if (Array.isArray(value)) selectedValues.value = value
    else model.value = value
  }
})
const { controlId, fieldAttrs } = useFormControl(fieldValue, () => props.id)
const resolvedId = computed(() => controlId.value ?? generatedId)
const { errorId, errorAttrs } = useFieldError(
  resolvedId,
  () => props.error,
  () => fieldAttrs.value["aria-describedby"]
)
const selectedOption = computed(() => props.options.find((opt) => opt.value === model.value))

const labels = computed(() => new Map(props.options.map((option) => [option.value, option.label])))
const displayValue = computed(() => {
  if (props.selectedLabel) return props.selectedLabel
  if (selectedValues.value) {
    return selectedValues.value.map((value) => labels.value.get(value) ?? value).join(", ")
  }
  if (selectedOption.value) return selectedOption.value.label
  return model.value || ""
})

const resolvedPlaceholder = computed(() => props.placeholder ?? messages.value.common.select)

const isClearable = computed(
  () =>
    (multiple.value ? Boolean(selectedValues.value?.length) : Boolean(model.value)) &&
    !props.disabled &&
    props.clearable
)

const handleArrowOpen = () => {
  isOpen.value = true
}

const handleSelect = (opt: SearchSelectOption) => {
  if (selectedValues.value) {
    const selected = new Set(selectedValues.value)
    if (selected.has(opt.value)) selected.delete(opt.value)
    else selected.add(opt.value)
    selectedValues.value = [...selected]
    emit("select", opt)
    return
  }
  model.value = opt.value
  emit("select", opt)
  isOpen.value = false
}

const handleCustomInput = (customValue: string) => {
  if (!props.allowCustom) return
  const normalized = customValue.trim()
  handleSelect({ value: normalized, label: normalized })
}

const handleSearch = (query: string) => {
  emit("search", query)
}

const handleClear = () => {
  if (multiple.value) selectedValues.value = []
  else model.value = ""
  emit("clear")
  // The clear button disappears, so its focus has to go somewhere useful
  triggerRef.value?.focus()
}
</script>

<template>
  <div :class="part('root', 'relative flex flex-col gap-1.5')">
    <label
      v-if="props.label"
      :class="part('label', 'text-body-sm text-fg-500 leading-none font-semibold')"
      :for="resolvedId"
    >
      {{ props.label }}
    </label>

    <popover-root v-model:open="isOpen">
      <popover-anchor as-child>
        <div
          class="group duration-fast relative flex h-(--ui-input-height-md) items-center rounded-(--ui-input-radius) border transition-[border-color,box-shadow]"
          :class="
            cn(
              'bg-surface',
              props.disabled
                ? 'border-border-200 cursor-not-allowed opacity-50'
                : props.error
                  ? 'border-danger bg-danger-light focus-within:border-danger focus-within:ring-danger/20 focus-within:ring-2'
                  : isOpen
                    ? 'border-primary ring-primary/20 ring-2'
                    : 'border-border-200 hover:border-fg-400 focus-within:border-primary focus-within:ring-primary/20 focus-within:ring-2'
            )
          "
        >
          <popover-trigger as-child>
            <button
              v-bind="{ ...fieldAttrs, ...errorAttrs }"
              :id="resolvedId"
              ref="triggerRef"
              type="button"
              role="combobox"
              class="flex h-full w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-[inherit] px-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset disabled:cursor-not-allowed"
              :aria-label="props.label ? undefined : resolvedPlaceholder"
              :disabled="props.disabled"
              @keydown.down.prevent="handleArrowOpen"
              @keydown.up.prevent="handleArrowOpen"
            >
              <span
                class="flex min-w-0 flex-1 items-center gap-2"
                :class="isClearable && 'pr-6'"
              >
                <span
                  v-if="selectedOption?.swatchHex"
                  class="border-border-200 size-3.5 shrink-0 rounded-xs border"
                  :style="{ backgroundColor: selectedOption.swatchHex }"
                />
                <span
                  class="truncate text-sm"
                  :class="displayValue ? 'text-fg' : 'text-fg-500'"
                >
                  {{ displayValue || resolvedPlaceholder }}
                </span>
              </span>

              <span class="text-fg-400 flex shrink-0 items-center gap-1.5">
                <tact-icon
                  v-if="props.loading && !displayValue"
                  class="text-primary animate-spin"
                  :icon="Loader2"
                  :size="16"
                />
                <tact-icon
                  :icon="ChevronDown"
                  :size="16"
                  :class="
                    isOpen
                      ? 'rotate-180 transition-transform duration-200'
                      : 'transition-transform duration-200'
                  "
                />
              </span>
            </button>
          </popover-trigger>

          <button
            v-if="isClearable"
            type="button"
            class="text-fg-500 hover:bg-surface-200 hover:text-fg absolute end-8 inline-flex size-(--ui-control-h-xxs) cursor-pointer items-center justify-center rounded-(--ui-button-radius) transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            :aria-label="messages.common.clear"
            @click="handleClear"
          >
            <tact-icon
              :icon="X"
              :size="14"
            />
          </button>
        </div>
      </popover-anchor>

      <tact-search-select-dropdown
        :model-value="model"
        :selected-values="selectedValues"
        :is-open="isOpen"
        :label="props.label ?? resolvedPlaceholder"
        :options="props.options"
        :search-placeholder="props.searchPlaceholder"
        :loading="props.loading"
        :server-filter="props.serverFilter"
        :allow-custom="props.allowCustom"
        :test-id="props.testId"
        :portal-target="props.portalTarget"
        @select="handleSelect"
        @custom-input="handleCustomInput"
        @search="handleSearch"
      />
    </popover-root>

    <p
      v-if="props.error"
      :id="errorId"
      :class="part('error', 'text-danger-ink text-xs leading-snug')"
    >
      {{ props.error }}
    </p>
  </div>
</template>
