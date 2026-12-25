<script setup lang="ts" generic="T extends OptionPickerItem = OptionPickerItem">
import { computed, ref, watch } from "vue"
import { DialogDescription, DialogTitle } from "reka-ui"
import { X } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { groupOptionPickerItems } from "../../../lib/optionPicker"
import type { OptionPickerGroup, OptionPickerItem, OptionPickerVariant } from "../../../types"
import TactButton from "../../ui/TactButton.vue"
import TactDialog from "../../ui/TactDialog.vue"
import TactSearchField from "../filter/TactSearchField.vue"

const props = withDefaults(
  defineProps<{
    items: readonly T[]
    excludedValues?: readonly (string | number)[]
    selectedValue?: string | number
    title?: string
    hint?: string
    searchPlaceholder?: string
    emptyText?: string
    variant?: OptionPickerVariant
    groupBy?: (items: readonly T[], search: string) => OptionPickerGroup<T>[]
  }>(),
  {
    excludedValues: () => [],
    selectedValue: "",
    title: undefined,
    hint: undefined,
    searchPlaceholder: undefined,
    emptyText: undefined,
    variant: "simple",
    groupBy: undefined
  }
)

const open = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  select: [item: T]
}>()

const { messages } = useUiKitConfig()
const searchQuery = ref("")

const isDetailed = computed(() => props.variant === "detailed")
const resolvedTitle = computed(() => props.title ?? messages.value.common.select)
const resolvedHint = computed(() => props.hint ?? "")
const resolvedSearchPlaceholder = computed(
  () => props.searchPlaceholder ?? messages.value.common.search
)
const resolvedEmptyText = computed(() => props.emptyText ?? messages.value.common.noResults)

const dialogMaxWidth = computed(() => (isDetailed.value ? "max-w-2xl" : "max-w-lg"))

const dialogMaxHeight = computed(() =>
  isDetailed.value ? "max-h-[min(85vh,640px)]" : "max-h-[min(70vh,420px)]"
)

const availableItems = computed(() => {
  const excluded = new Set(props.excludedValues.map((value) => String(value).toLowerCase()))
  return props.items.filter((item) => !excluded.has(String(item.value).toLowerCase()))
})

const sortedItems = computed(() =>
  [...availableItems.value].sort((left, right) =>
    String(left.label ?? left.value).localeCompare(String(right.label ?? right.value))
  )
)

const groupedItems = computed(() => {
  const grouper = props.groupBy ?? groupOptionPickerItems
  return grouper(availableItems.value, searchQuery.value)
})

const hasResults = computed(() =>
  isDetailed.value
    ? groupedItems.value.some((group) => group.items.length > 0)
    : sortedItems.value.length > 0
)

const badgeLabel = (item: T) => String(item.badge ?? item.value).toUpperCase()

const isSelected = (value: string | number) =>
  String(value).toLowerCase() === String(props.selectedValue).toLowerCase()

const handleSelect = (item: T) => {
  emit("select", item)
  open.value = false
}

const handleClose = () => {
  open.value = false
}

watch(open, (isOpen) => {
  if (!isOpen) searchQuery.value = ""
})
</script>

<template>
  <tact-dialog
    v-model="open"
    :custom-class="`${dialogMaxHeight} overflow-hidden`"
    :max-width="dialogMaxWidth"
  >
    <div
      class="flex flex-col gap-4"
      :class="
        isDetailed ? 'max-h-[calc(min(85vh,640px)-3rem)]' : 'max-h-[calc(min(70vh,420px)-3rem)]'
      "
    >
      <div class="flex items-center justify-between gap-4">
        <dialog-title class="text-fg text-lg font-semibold">
          {{ resolvedTitle }}
        </dialog-title>
        <tact-button
          variant="ghost"
          size="sm"
          :aria-label="messages.common.close"
          :icon="X"
          @click="handleClose"
        />
      </div>

      <dialog-description
        :class="isDetailed && resolvedHint ? 'text-body-sm text-fg-500' : 'sr-only'"
      >
        {{ isDetailed && resolvedHint ? resolvedHint : resolvedTitle }}
      </dialog-description>

      <tact-search-field
        v-if="isDetailed"
        v-model="searchQuery"
        :placeholder="resolvedSearchPlaceholder"
      />

      <div class="min-h-0 flex-1 overflow-y-auto pr-1">
        <div
          v-if="!hasResults"
          class="border-border-300 text-body-sm text-fg-500 rounded-lg border border-dashed px-4 py-8 text-center"
        >
          {{ resolvedEmptyText }}
        </div>

        <div
          v-else-if="isDetailed"
          class="flex flex-col gap-5"
        >
          <section
            v-for="group in groupedItems"
            :key="group.name"
            class="flex flex-col gap-2"
          >
            <h3
              v-if="group.name && group.items.length"
              class="text-label-sm text-fg-500 px-1 font-semibold tracking-wide uppercase"
            >
              {{ group.name }}
            </h3>

            <div class="grid grid-cols-1 gap-1 sm:grid-cols-2">
              <button
                v-for="item in group.items"
                :key="item.value"
                type="button"
                class="flex min-w-0 cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors"
                :class="
                  isSelected(item.value)
                    ? 'bg-primary-50 hover:bg-primary-100'
                    : 'hover:bg-surface-100'
                "
                @click="handleSelect(item)"
              >
                <slot
                  name="leading"
                  :item="item"
                  :selected="isSelected(item.value)"
                >
                  <span
                    class="bg-primary-100 text-primary-500 inline-flex shrink-0 items-center justify-center rounded-md px-2 py-1 text-[10px] leading-none font-bold tracking-tight uppercase"
                  >
                    {{ badgeLabel(item) }}
                  </span>
                </slot>
                <span class="text-body-sm text-fg min-w-0 leading-snug font-medium">
                  {{ item.label ?? badgeLabel(item) }}
                </span>
                <slot
                  name="trailing"
                  :item="item"
                  :selected="isSelected(item.value)"
                />
              </button>
            </div>
          </section>
        </div>

        <div
          v-else
          class="grid grid-cols-2 gap-1.5"
        >
          <button
            v-for="item in sortedItems"
            :key="item.value"
            type="button"
            class="flex min-w-0 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors"
            :class="
              isSelected(item.value) ? 'bg-primary-50 hover:bg-primary-100' : 'hover:bg-surface-100'
            "
            @click="handleSelect(item)"
          >
            <slot
              name="leading"
              :item="item"
              :selected="isSelected(item.value)"
            >
              <span
                class="bg-primary-100 text-primary-500 inline-flex shrink-0 items-center justify-center rounded-md px-2 py-1 text-[10px] leading-none font-bold tracking-tight uppercase"
              >
                {{ badgeLabel(item) }}
              </span>
            </slot>
            <span class="text-body-sm text-fg min-w-0 leading-snug font-medium">
              {{ item.label ?? badgeLabel(item) }}
            </span>
            <slot
              name="trailing"
              :item="item"
              :selected="isSelected(item.value)"
            />
          </button>
        </div>
      </div>
    </div>
  </tact-dialog>
</template>
