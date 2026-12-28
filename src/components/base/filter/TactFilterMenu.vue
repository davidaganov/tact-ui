<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from "reka-ui"
import { ChevronDown, Filter, RotateCcw } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { cn } from "../../../lib/cn"
import { splitFilterCommaValues, toFilterDraftMap } from "../../../lib/filterMenu"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../../lib/focusModality"
import type { ButtonSize, FilterFieldDefinition, FilterValues } from "../../../types"
import TactButton from "../../ui/TactButton.vue"
import TactIcon from "../../ui/TactIcon.vue"
import TactFilterMenuField from "./TactFilterMenuField.vue"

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

const resolveFieldResetValue = (field: FilterFieldDefinition): string => {
  const defaultValue = props.defaultValues?.[field.key] ?? field.defaultValue
  if (defaultValue !== undefined) return defaultValue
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

const isRangeKeyActive = (key: string) =>
  (props.modelValue[key] ?? "") !== (props.defaultValues?.[key] ?? "")

const isFieldActive = (field: FilterFieldDefinition): boolean => {
  if (field.type === "number-range" && field.minKey && field.maxKey) {
    return isRangeKeyActive(field.minKey) || isRangeKeyActive(field.maxKey)
  }

  const value = props.modelValue[field.key]
  if (field.type === "checkbox-group") return splitFilterCommaValues(value).length > 0
  if (value === undefined || value === null || value === resolveFieldResetValue(field)) return false

  const hasDefault = (props.defaultValues?.[field.key] ?? field.defaultValue) !== undefined
  return hasDefault || (value !== "" && value !== "all")
}

const activeFiltersCount = computed(() => props.fields.filter(isFieldActive).length)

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
  // Keep the keys that do not belong to `fields`, exactly as `handleApply` does
  const next = { ...props.modelValue, ...resetObj }
  draftValues.value = toFilterDraftMap(next)
  emit("update:modelValue", next)
  emit("reset")
  isOpen.value = false
}

const handleApply = () => {
  emit("update:modelValue", { ...draftValues.value })
  isOpen.value = false
}

// Compared by content: a parent that builds the object inline passes a new one on every render,
// and that must not wipe the draft while the menu is open
watch(
  () => JSON.stringify(props.modelValue),
  () => {
    draftValues.value = toFilterDraftMap(props.modelValue)
  }
)
</script>

<template>
  <popover-root
    :open="isOpen"
    @update:open="handleOpenChange"
  >
    <popover-trigger as-child>
      <tact-button
        variant="outline"
        :size="props.size"
        :class="cn(props.btnClass)"
        :disabled="props.disabled"
      >
        <template #icon-left>
          <tact-icon
            :icon="Filter"
            :size="15"
            :class="activeFiltersCount > 0 ? 'text-primary' : 'text-fg-500'"
          />
        </template>
        <span>{{ props.buttonLabel || messages.common.filters }}</span>
        <span
          v-if="activeFiltersCount > 0"
          class="bg-primary inline-flex size-5 items-center justify-center rounded-(--ui-badge-radius) text-xs font-semibold text-(--ui-primary-on) tabular-nums"
        >
          {{ activeFiltersCount }}
        </span>
        <template #icon-right>
          <tact-icon
            :icon="ChevronDown"
            :size="14"
            :class="isOpen ? 'rotate-180 transition-transform' : 'transition-transform'"
          />
        </template>
      </tact-button>
    </popover-trigger>

    <popover-portal>
      <popover-content
        data-ui-panel="dropdown"
        side="bottom"
        align="start"
        class="border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 z-(--ui-z-popover) max-h-[min(75vh,var(--reka-popover-content-available-height))] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-(--ui-dropdown-radius) border p-(--ui-card-padding) outline-none"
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
            <tact-icon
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
              <tact-filter-menu-field
                :field="field"
                :draft-values="draftValues"
                @update-draft="handleDraftUpdate"
                @field-search="handleFieldSearch"
              />
            </slot>
          </div>

          <div class="mt-2 flex items-center justify-end gap-2">
            <tact-button
              variant="ghost"
              size="sm"
              @click="handleReset"
            >
              {{ messages.common.reset }}
            </tact-button>
            <tact-button
              variant="solid"
              size="sm"
              @click="handleApply"
            >
              {{ messages.common.apply }}
            </tact-button>
          </div>
        </div>
      </popover-content>
    </popover-portal>
  </popover-root>
</template>
