<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from "reka-ui"
import { ChevronDown, Filter, RotateCcw } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { cn } from "../../../lib/cn"
import { splitFilterCommaValues, toFilterDraftMap } from "../../../lib/filterMenu"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../../lib/focusModality"
import type { ButtonSize, FilterFieldDefinition, FilterValues } from "../../../types"
import UiButton from "../../ui/UiButton.vue"
import UiIcon from "../../ui/UiIcon.vue"
import BaseFilterMenuField from "./BaseFilterMenuField.vue"

const props = withDefaults(
  defineProps<{
    modelValue: FilterValues
    fields: FilterFieldDefinition[]
    buttonLabel?: string
    disabled?: boolean
    btnClass?: string
    size?: ButtonSize
    defaultValues?: FilterValues
  }>(),
  {
    buttonLabel: undefined,
    disabled: false,
    btnClass: "",
    size: "md",
    defaultValues: undefined
  }
)

const emit = defineEmits<{
  (e: "update:modelValue", value: FilterValues): void
  (e: "field-search", key: string, query: string): void
  (e: "reset"): void
}>()

const { messages } = useUiKitConfig()

const isOpen = ref(false)
const draftValues = ref<Record<string, string>>(toFilterDraftMap(props.modelValue))

const activeFiltersCount = computed(() => {
  return props.fields.reduce((count, field) => {
    if (field.type === "number-range" && field.minKey && field.maxKey) {
      const minVal = props.modelValue[field.minKey]
      const maxVal = props.modelValue[field.maxKey]
      const defaultMin = props.defaultValues?.[field.minKey]
      const defaultMax = props.defaultValues?.[field.maxKey]
      return minVal !== defaultMin || maxVal !== defaultMax ? count + 1 : count
    }

    const val = props.modelValue[field.key]
    if (field.type === "checkbox-group") {
      return splitFilterCommaValues(val).length > 0 ? count + 1 : count
    }
    if (props.defaultValues) {
      return val !== undefined && val !== props.defaultValues[field.key] ? count + 1 : count
    }
    if (field.defaultValue !== undefined) {
      return val !== undefined && val !== field.defaultValue ? count + 1 : count
    }
    if (val !== undefined && val !== null && val !== "" && val !== "all") {
      return count + 1
    }
    return count
  }, 0)
})

const handleOpenChange = (open: boolean) => {
  isOpen.value = open
  if (open) {
    initFocusModality()
    draftValues.value = toFilterDraftMap(props.modelValue)
  }
}

const handleDraftUpdate = (key: string, value: string) => {
  draftValues.value[key] = value
}

const handleFieldSearch = (key: string, query: string) => {
  emit("field-search", key, query)
}

const resolveFieldResetValue = (field: FilterFieldDefinition): string => {
  if (props.defaultValues?.[field.key] !== undefined) {
    return props.defaultValues[field.key] ?? ""
  }
  if (field.defaultValue !== undefined) {
    return field.defaultValue
  }
  if (
    field.type === "text" ||
    field.type === "search-select" ||
    field.type === "checkbox-group" ||
    field.type === "date"
  ) {
    return ""
  }
  return "all"
}

const handleReset = () => {
  const resetObj: Record<string, string> = {}
  for (const field of props.fields) {
    if (field.type === "number-range" && field.minKey && field.maxKey) {
      resetObj[field.minKey] = props.defaultValues?.[field.minKey] ?? ""
      resetObj[field.maxKey] = props.defaultValues?.[field.maxKey] ?? ""
      continue
    }
    resetObj[field.key] = resolveFieldResetValue(field)
  }
  draftValues.value = resetObj
  emit("update:modelValue", resetObj)
  emit("reset")
  isOpen.value = false
}

const handleApply = () => {
  emit("update:modelValue", { ...draftValues.value })
  isOpen.value = false
}

watch(
  () => props.modelValue,
  (val) => {
    draftValues.value = toFilterDraftMap(val)
  },
  { deep: true }
)
</script>

<template>
  <popover-root
    :open="isOpen"
    @update:open="handleOpenChange"
  >
    <popover-trigger as-child>
      <ui-button
        variant="outline"
        :size="props.size"
        :class="cn(props.btnClass)"
        :disabled="props.disabled"
      >
        <template #icon-left>
          <ui-icon
            :icon="Filter"
            :size="15"
            :class="activeFiltersCount > 0 ? 'text-primary' : 'text-fg-500'"
          />
        </template>
        <span>{{ props.buttonLabel || messages.common.filters }}</span>
        <span
          v-if="activeFiltersCount > 0"
          class="bg-primary inline-flex size-5 items-center justify-center rounded-full text-xs font-semibold text-(--ui-primary-on) tabular-nums"
        >
          {{ activeFiltersCount }}
        </span>
        <template #icon-right>
          <ui-icon
            :icon="ChevronDown"
            :size="14"
            :class="isOpen ? 'rotate-180 transition-transform' : 'transition-transform'"
          />
        </template>
      </ui-button>
    </popover-trigger>

    <popover-portal>
      <popover-content
        side="bottom"
        align="start"
        class="border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 z-(--ui-z-popover) max-h-[min(75vh,var(--reka-popover-content-available-height))] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border p-4 outline-none"
        :side-offset="8"
        :collision-padding="16"
        @close-auto-focus="preventPointerCloseAutoFocus"
      >
        <div class="mb-3 flex items-center justify-between">
          <span class="text-body-sm text-fg font-semibold">
            {{ messages.common.filters }}
          </span>
          <button
            v-if="activeFiltersCount > 0"
            type="button"
            class="text-fg-500 hover:text-primary inline-flex cursor-pointer items-center gap-1 text-xs"
            @click="handleReset"
          >
            <ui-icon
              :icon="RotateCcw"
              :size="12"
            />
            {{ messages.common.reset }}
          </button>
        </div>

        <div class="flex flex-col gap-3">
          <div
            v-for="field in props.fields"
            :key="field.key"
          >
            <slot
              :name="`field-${field.key}`"
              :field="field"
              :value="draftValues[field.key] ?? ''"
              :draft-values="draftValues"
              :update="(val: string) => handleDraftUpdate(field.key, val)"
              :update-key="handleDraftUpdate"
            >
              <label
                v-if="field.type === 'custom'"
                class="text-body-sm text-fg-500 mb-1.5 block leading-none font-semibold"
              >
                {{ field.label }}
              </label>
              <base-filter-menu-field
                :field="field"
                :draft-values="draftValues"
                @update-draft="handleDraftUpdate"
                @field-search="handleFieldSearch"
              />
            </slot>
          </div>

          <div class="mt-2 flex items-center justify-end gap-2">
            <ui-button
              variant="ghost"
              size="sm"
              @click="handleReset"
            >
              {{ messages.common.reset }}
            </ui-button>
            <ui-button
              variant="solid"
              size="sm"
              @click="handleApply"
            >
              {{ messages.common.apply }}
            </ui-button>
          </div>
        </div>
      </popover-content>
    </popover-portal>
  </popover-root>
</template>
