<script setup lang="ts">
import { computed, useId } from "vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { splitFilterCommaValues } from "../../../lib/filterMenu"
import type { FilterFieldDefinition } from "../../../types"
import TactCheckbox from "../../ui/TactCheckbox.vue"
import TactDatePicker from "../../ui/TactDatePicker.vue"
import TactInput from "../../ui/TactInput.vue"
import TactSearchSelect from "../../ui/TactSearchSelect.vue"
import TactSelect from "../../ui/TactSelect.vue"

const props = defineProps<{
  field: FilterFieldDefinition
  draftValues: Record<string, string>
}>()

const emit = defineEmits<{
  (e: "update-draft", key: string, value: string): void
  (e: "field-search", key: string, query: string): void
}>()

const { messages } = useUiKitConfig()
const labelId = useId()

const isServerFiltered = computed(
  () => props.field.serverFilter ?? props.field.optionsLoading !== undefined
)

const isCheckboxSelected = (optionValue: string): boolean =>
  splitFilterCommaValues(props.draftValues[props.field.key]).includes(optionValue)

const toggleCheckboxOption = (optionValue: string) => {
  const current = splitFilterCommaValues(props.draftValues[props.field.key])
  const next = current.includes(optionValue)
    ? current.filter((item) => item !== optionValue)
    : [...current, optionValue]
  emit("update-draft", props.field.key, next.join(","))
}

const handleDraftChange = (key: string, value: string | number) => {
  emit("update-draft", key, String(value))
}

const handleSearch = (query: string) => {
  emit("field-search", props.field.key, query)
}
</script>

<template>
  <tact-date-picker
    v-if="props.field.type === 'date'"
    size="sm"
    :model-value="props.draftValues[props.field.key]"
    :label="props.field.label"
    :min="props.field.min"
    :max="props.field.max"
    @update:model-value="handleDraftChange(props.field.key, $event)"
  />

  <tact-input
    v-else-if="props.field.type === 'text'"
    size="sm"
    :model-value="props.draftValues[props.field.key]"
    :label="props.field.label"
    :placeholder="props.field.placeholder"
    @update:model-value="handleDraftChange(props.field.key, $event)"
  />

  <tact-search-select
    v-else-if="props.field.type === 'search-select'"
    :server-filter="isServerFiltered"
    :model-value="props.draftValues[props.field.key]"
    :label="props.field.label"
    :options="props.field.options || []"
    :loading="props.field.optionsLoading"
    :placeholder="props.field.placeholder"
    :search-placeholder="props.field.searchPlaceholder"
    @update:model-value="handleDraftChange(props.field.key, $event)"
    @search="handleSearch"
  />

  <div
    v-else-if="props.field.type === 'number-range' && props.field.minKey && props.field.maxKey"
    class="flex flex-col gap-1.5"
    role="group"
    :aria-labelledby="labelId"
  >
    <span
      :id="labelId"
      class="text-body-sm text-fg-500 leading-none font-semibold"
    >
      {{ props.field.label }}
    </span>
    <div class="grid grid-cols-2 gap-2">
      <tact-input
        type="number"
        size="sm"
        :model-value="props.draftValues[props.field.minKey]"
        :min="props.field.minValue"
        :max="props.field.maxValue"
        :step="props.field.step ?? 1"
        :aria-label="props.field.minPlaceholder || messages.common.min"
        :placeholder="props.field.minPlaceholder || messages.common.min"
        @update:model-value="handleDraftChange(props.field.minKey!, $event)"
      />
      <tact-input
        type="number"
        size="sm"
        :model-value="props.draftValues[props.field.maxKey]"
        :min="props.field.minValue"
        :max="props.field.maxValue"
        :step="props.field.step ?? 1"
        :aria-label="props.field.maxPlaceholder || messages.common.max"
        :placeholder="props.field.maxPlaceholder || messages.common.max"
        @update:model-value="handleDraftChange(props.field.maxKey!, $event)"
      />
    </div>
  </div>

  <div
    v-else-if="props.field.type === 'checkbox-group'"
    class="flex flex-col gap-1.5"
    role="group"
    :aria-labelledby="labelId"
  >
    <span
      :id="labelId"
      class="text-body-sm text-fg-500 leading-none font-semibold"
    >
      {{ props.field.label }}
    </span>
    <div class="flex max-h-60 flex-col gap-0.5 overflow-y-auto">
      <label
        v-for="option in props.field.options || []"
        :key="option.value"
        class="text-body-sm text-fg hover:bg-surface-100 flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors"
      >
        <tact-checkbox
          :model-value="isCheckboxSelected(option.value)"
          @update:model-value="toggleCheckboxOption(option.value)"
        />
        <span class="truncate">{{ option.label }}</span>
      </label>
    </div>
  </div>

  <tact-select
    v-else
    width="w-full"
    :model-value="props.draftValues[props.field.key]"
    :label="props.field.label"
    :placeholder="props.field.placeholder ?? messages.common.select"
    :options="props.field.options || []"
    :ui="{ label: 'text-fg-500 leading-none font-semibold' }"
    @update:model-value="handleDraftChange(props.field.key, $event)"
  />
</template>
