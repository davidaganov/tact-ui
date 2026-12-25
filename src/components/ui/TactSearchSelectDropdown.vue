<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from "vue"
import { PopoverContent, PopoverPortal } from "reka-ui"
import { Check, Loader2, Search } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import type { SearchSelectOption } from "../../types"
import TactIcon from "./TactIcon.vue"
import TactInput from "./TactInput.vue"
import TactScrollBlock from "./TactScrollBlock.vue"

const props = withDefaults(
  defineProps<{
    modelValue: string
    isOpen: boolean
    label: string
    options: SearchSelectOption[]
    searchPlaceholder?: string
    loading?: boolean
    serverFilter?: boolean
    allowCustom?: boolean
    testId?: string
    portalTarget?: HTMLElement
  }>(),
  {
    searchPlaceholder: undefined,
    loading: false,
    serverFilter: false,
    allowCustom: false,
    testId: undefined,
    portalTarget: undefined
  }
)

const emit = defineEmits<{
  (e: "select", option: SearchSelectOption): void
  (e: "custom-input", value: string): void
  (e: "search", query: string): void
}>()

const { messages } = useUiKitConfig()

const search = ref("")
const searchInputRef = ref<InstanceType<typeof TactInput> | null>(null)

const filteredOptions = computed(() => {
  if (props.serverFilter) return props.options
  const q = search.value.trim().toLowerCase()
  if (!q) return props.options
  return props.options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(q) ||
      opt.value.toLowerCase().includes(q) ||
      (opt.description && opt.description.toLowerCase().includes(q))
  )
})

const resolvedSearchPlaceholder = computed(
  () => props.searchPlaceholder ?? messages.value.common.search
)

const focusSearchInput = () => {
  nextTick(() => {
    searchInputRef.value?.focus()
  })
}

const listboxId = useId()
const listRef = ref<HTMLElement | null>(null)
const highlightedIndex = ref(0)

const optionId = (index: number) => `${listboxId}-${index}`
const activeOptionId = computed(() =>
  filteredOptions.value[highlightedIndex.value] ? optionId(highlightedIndex.value) : undefined
)

const highlight = (index: number) => {
  highlightedIndex.value = index
}

const scrollToHighlighted = () => {
  nextTick(() => {
    listRef.value
      ?.querySelector<HTMLElement>("[data-highlighted]")
      ?.scrollIntoView?.({ block: "nearest" })
  })
}

const moveHighlight = (step: number) => {
  const count = filteredOptions.value.length
  if (!count) return
  highlight((highlightedIndex.value + step + count) % count)
  scrollToHighlighted()
}

const handleSelect = (opt: SearchSelectOption) => {
  emit("select", opt)
}

const handleEnterKey = (event: KeyboardEvent) => {
  // Enter confirms the candidate of an input method editor, not the option
  if (event.isComposing) return
  event.preventDefault()

  const option = filteredOptions.value[highlightedIndex.value]
  if (option) handleSelect(option)
  else if (props.allowCustom && search.value.trim()) emit("custom-input", search.value)
}

watch(search, (query) => {
  highlight(0)
  if (props.isOpen) emit("search", query)
})

// Server results replace the list without a new query, so the old index may point past its end
watch(
  () => filteredOptions.value.length,
  (count) => {
    if (highlightedIndex.value >= count) highlight(0)
  }
)

watch(
  () => props.isOpen,
  (open) => {
    if (!open) return
    initFocusModality()
    // Clearing a previous query already emits an empty search
    if (search.value) search.value = ""
    else emit("search", "")

    highlight(
      Math.max(
        0,
        props.options.findIndex((opt) => opt.value === props.modelValue)
      )
    )
    focusSearchInput()
    scrollToHighlighted()
  }
)
</script>

<template>
  <popover-portal :to="props.portalTarget">
    <popover-content
      data-ui-panel="dropdown"
      position-strategy="fixed"
      side="bottom"
      align="start"
      class="border-border-200 bg-surface data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 z-(--ui-z-popover) flex max-h-[min(260px,var(--reka-popper-available-height))] w-(--reka-popper-anchor-width) min-w-44 flex-col overflow-hidden rounded-md border shadow-lg"
      :data-testid="props.testId"
      :side-offset="4"
      :collision-padding="16"
      :avoid-collisions="true"
      :aria-label="props.label"
      @open-auto-focus.prevent="focusSearchInput"
      @close-auto-focus="preventPointerCloseAutoFocus"
    >
      <div class="border-border-100 shrink-0 border-b p-1.5">
        <tact-input
          ref="searchInputRef"
          v-model="search"
          size="sm"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded="true"
          autocomplete="off"
          :aria-activedescendant="activeOptionId"
          :aria-controls="filteredOptions.length ? listboxId : undefined"
          :aria-label="resolvedSearchPlaceholder"
          :placeholder="resolvedSearchPlaceholder"
          :leading-icon="Search"
          @keydown.down.prevent="moveHighlight(1)"
          @keydown.up.prevent="moveHighlight(-1)"
          @keydown.enter="handleEnterKey"
        >
          <template
            v-if="props.loading"
            #trailing
          >
            <tact-icon
              class="text-primary animate-spin"
              :icon="Loader2"
              :size="14"
            />
          </template>
        </tact-input>
      </div>

      <tact-scroll-block
        class="search-select-scroll min-h-0 flex-1"
        :offset-x="6"
      >
        <div class="p-1 text-sm">
          <div
            v-if="props.loading && !props.options.length"
            class="text-fg-500 flex items-center justify-center gap-2 py-4 text-xs"
            role="status"
          >
            <tact-icon
              class="animate-spin"
              :icon="Loader2"
              :size="14"
            />
            {{ messages.common.loading }}
          </div>

          <div
            v-else-if="filteredOptions.length > 0"
            :id="listboxId"
            ref="listRef"
            class="grid gap-0.5"
            role="listbox"
            :aria-label="props.label"
          >
            <div
              v-for="(opt, index) in filteredOptions"
              :id="optionId(index)"
              :key="opt.value"
              class="data-highlighted:bg-primary-50 flex cursor-pointer items-center justify-between rounded-sm px-2.5 py-2 transition-colors"
              :class="opt.value === props.modelValue && 'text-primary-500 font-medium'"
              role="option"
              :aria-selected="opt.value === props.modelValue"
              :data-highlighted="index === highlightedIndex ? '' : undefined"
              @click="() => handleSelect(opt)"
              @pointermove="() => highlight(index)"
            >
              <div class="flex min-w-0 flex-col gap-0.5">
                <div class="flex items-center gap-2">
                  <span
                    v-if="opt.swatchHex"
                    class="border-border-200 size-3.5 shrink-0 rounded-full border"
                    :style="{ backgroundColor: opt.swatchHex }"
                  />
                  <span class="truncate text-xs font-medium">{{ opt.label }}</span>
                </div>
                <span
                  v-if="opt.description"
                  class="text-fg-500 truncate text-[11px]"
                >
                  {{ opt.description }}
                </span>
              </div>

              <tact-icon
                v-if="opt.value === props.modelValue"
                class="text-primary shrink-0"
                :icon="Check"
                :size="14"
              />
            </div>
          </div>

          <p
            v-else
            class="text-fg-500 px-2 py-3 text-center text-xs"
            role="status"
          >
            {{ messages.common.noResults }}
          </p>
        </div>
      </tact-scroll-block>
    </popover-content>
  </popover-portal>
</template>

<style scoped>
.search-select-scroll {
  max-height: calc(min(260px, var(--reka-popper-available-height, 260px)) - 52px);
}
</style>
