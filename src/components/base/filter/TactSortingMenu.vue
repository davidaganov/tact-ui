<script setup lang="ts" generic="TOrder extends SortDirection = SortDirection">
import { computed, ref, useId, watch } from "vue"
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from "reka-ui"
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { cn } from "../../../lib/cn"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../../lib/focusModality"
import type { ButtonSize, SortDirection, SortOption, SortValue } from "../../../types"
import TactButton from "../../ui/TactButton.vue"
import TactIcon from "../../ui/TactIcon.vue"
import TactSelect from "../../ui/TactSelect.vue"

const props = withDefaults(
  defineProps<{
    modelValue: SortValue<TOrder>
    options: SortOption[]
    buttonLabel?: string
    disabled?: boolean
    btnClass?: string
    size?: ButtonSize
  }>(),
  {
    buttonLabel: undefined,
    disabled: false,
    btnClass: "",
    size: "md"
  }
)

const emit = defineEmits<{
  (e: "update:modelValue", value: SortValue<TOrder>): void
}>()

const { messages } = useUiKitConfig()

const isOpen = ref(false)
const orderLabelId = useId()
const draftField = ref(props.modelValue.field)
const draftOrder = ref<SortDirection>(props.modelValue.order)

const selectOptions = computed(() =>
  props.options.map((opt) => ({
    label: opt.label,
    value: opt.value
  }))
)

const currentFieldLabel = computed(() => {
  const found = props.options.find((opt) => opt.value === props.modelValue.field)
  return found?.label || ""
})

const isSortActive = computed(() => {
  if (props.options.length === 0) return false
  const defaultOption = props.options[0]
  return props.modelValue.field !== defaultOption?.value || props.modelValue.order !== "asc"
})

const handleOpenChange = (open: boolean) => {
  isOpen.value = open
  if (open) {
    initFocusModality()
    draftField.value = props.modelValue.field
    draftOrder.value = props.modelValue.order
  }
}

const handleSetAscending = () => {
  draftOrder.value = "asc"
}

const handleSetDescending = () => {
  draftOrder.value = "desc"
}

const handleCancel = () => {
  isOpen.value = false
}

const handleApply = () => {
  emit("update:modelValue", {
    field: draftField.value,
    order: draftOrder.value as TOrder
  })
  isOpen.value = false
}

watch(
  () => props.modelValue,
  (val) => {
    draftField.value = val.field
    draftOrder.value = val.order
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
      <tact-button
        variant="outline"
        :size="props.size"
        :class="cn(props.btnClass)"
        :disabled="props.disabled"
      >
        <template #icon-left>
          <tact-icon
            :icon="ArrowUpDown"
            :size="15"
            :class="isSortActive ? 'text-primary' : 'text-fg-500'"
          />
        </template>
        <span class="truncate">
          {{ props.buttonLabel || messages.common.sortBy }}
          <span
            v-if="currentFieldLabel"
            class="text-fg-500 font-normal"
          >
            : {{ currentFieldLabel }}
          </span>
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
        :side-offset="8"
        :collision-padding="16"
        @close-auto-focus="preventPointerCloseAutoFocus"
        class="border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 z-(--ui-z-popover) w-80 max-h-(--reka-popover-content-available-height) overflow-auto rounded-(--ui-dropdown-radius) border p-(--ui-card-padding) outline-none"
      >
        <div class="mb-3 flex items-center justify-between">
          <span class="text-body-sm text-fg font-semibold">
            {{ messages.common.sortBy }}
          </span>
        </div>

        <div class="flex flex-col gap-3">
          <tact-select
            v-model="draftField"
            width="w-full"
            :label="messages.common.field"
            :options="selectOptions"
            :ui="{ root: 'gap-1', label: 'text-fg-500 font-normal' }"
          />

          <div
            role="group"
            :aria-labelledby="orderLabelId"
          >
            <span
              :id="orderLabelId"
              class="text-body-sm text-fg-500 mb-1 block"
            >
              {{ messages.common.order }}
            </span>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="text-body-sm focus-visible:ring-primary flex min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-(--ui-radius-control) border px-2.5 py-1.5 font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
                :class="
                  draftOrder === 'asc'
                    ? 'border-primary bg-primary-50 text-fg'
                    : 'border-border-200 text-fg-700 hover:bg-surface-100'
                "
                :aria-pressed="draftOrder === 'asc'"
                @click="handleSetAscending"
              >
                <tact-icon
                  class="shrink-0"
                  :icon="ArrowUp"
                  :size="14"
                />
                <span class="truncate">{{ messages.common.ascending }}</span>
              </button>

              <button
                type="button"
                class="text-body-sm focus-visible:ring-primary flex min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-(--ui-radius-control) border px-2.5 py-1.5 font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
                :class="
                  draftOrder === 'desc'
                    ? 'border-primary bg-primary-50 text-fg'
                    : 'border-border-200 text-fg-700 hover:bg-surface-100'
                "
                :aria-pressed="draftOrder === 'desc'"
                @click="handleSetDescending"
              >
                <tact-icon
                  class="shrink-0"
                  :icon="ArrowDown"
                  :size="14"
                />
                <span class="truncate">{{ messages.common.descending }}</span>
              </button>
            </div>
          </div>

          <div class="mt-2 flex items-center justify-end gap-2">
            <tact-button
              variant="ghost"
              size="sm"
              @click="handleCancel"
            >
              {{ messages.common.cancel }}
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
