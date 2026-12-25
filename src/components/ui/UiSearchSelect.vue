<script setup lang="ts">
import { computed, ref, useId } from "vue"
import { PopoverAnchor, PopoverRoot } from "reka-ui"
import { ChevronDown, Loader2, X } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import type { UiParts } from "../../types"
import type { SearchSelectOption } from "../../types"
import UiIcon from "./UiIcon.vue"
import UiSearchSelectDropdown from "./UiSearchSelectDropdown.vue"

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

const model = defineModel<string>({ default: "" })

const emit = defineEmits<{
  select: [option: SearchSelectOption]
  search: [query: string]
  clear: []
}>()

const { messages } = useUiKitConfig()
const generatedId = useId()
const isOpen = ref(false)

const resolvedId = computed(() => props.id ?? generatedId)
const selectedOption = computed(() => props.options.find((opt) => opt.value === model.value))

const displayValue = computed(() => {
  if (props.selectedLabel) return props.selectedLabel
  if (selectedOption.value) return selectedOption.value.label
  return model.value || ""
})

const resolvedPlaceholder = computed(() => props.placeholder ?? messages.value.common.select)

const toggleOpen = () => {
  if (props.disabled) return
  isOpen.value = !isOpen.value
}

const handleSelect = (opt: SearchSelectOption) => {
  model.value = opt.value
  emit("select", opt)
  isOpen.value = false
}

const handleCustomInput = (customValue: string) => {
  if (!props.allowCustom) return
  const normalized = customValue.trim()
  model.value = normalized
  emit("select", { value: normalized, label: normalized })
  isOpen.value = false
}

const handleSearch = (query: string) => {
  emit("search", query)
}

const handleClear = (event: MouseEvent) => {
  event.stopPropagation()
  model.value = ""
  emit("clear")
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
          :id="resolvedId"
          class="group bg-surface duration-fast flex h-(--ui-input-height-md) items-center justify-between gap-2 rounded-(--ui-input-radius) border px-3 transition-[border-color,box-shadow]"
          :class="
            cn(
              props.disabled
                ? 'border-border-200 cursor-not-allowed opacity-50'
                : props.error
                  ? 'border-danger bg-danger-light focus-within:border-danger cursor-pointer'
                  : isOpen
                    ? 'border-primary ring-primary/20 cursor-pointer ring-2'
                    : 'border-border-200 hover:border-fg-400 focus-within:border-primary focus-within:ring-primary/20 cursor-pointer focus-within:ring-2'
            )
          "
          :tabindex="props.disabled ? undefined : 0"
          @click="toggleOpen"
          @keydown.enter.prevent="toggleOpen"
          @keydown.space.prevent="toggleOpen"
        >
          <div class="flex min-w-0 flex-1 items-center gap-2">
            <span
              v-if="selectedOption?.swatchHex"
              class="border-border-200 size-3.5 shrink-0 rounded-full border"
              :style="{ backgroundColor: selectedOption.swatchHex }"
            />
            <span
              v-if="displayValue"
              class="text-fg truncate text-sm"
            >
              {{ displayValue }}
            </span>
            <span
              v-else
              class="text-fg-300 truncate text-sm"
            >
              {{ resolvedPlaceholder }}
            </span>
          </div>

          <div class="text-fg-400 flex shrink-0 items-center gap-1.5">
            <ui-icon
              v-if="props.loading && !displayValue"
              class="text-primary animate-spin"
              :icon="Loader2"
              :size="16"
            />
            <button
              v-else-if="model && !props.disabled && props.clearable"
              type="button"
              class="text-fg-400 hover:bg-surface-200 hover:text-fg inline-flex size-5 cursor-pointer items-center justify-center rounded-full transition-colors"
              @pointerdown.stop
              @click="handleClear"
            >
              <ui-icon
                :icon="X"
                :size="14"
              />
            </button>
            <ui-icon
              :icon="ChevronDown"
              :size="16"
              :class="
                isOpen
                  ? 'rotate-180 transition-transform duration-200'
                  : 'transition-transform duration-200'
              "
            />
          </div>
        </div>
      </popover-anchor>

      <ui-search-select-dropdown
        :model-value="model"
        :is-open="isOpen"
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
      :class="part('error', 'text-danger text-xs leading-snug')"
    >
      {{ props.error }}
    </p>
  </div>
</template>
