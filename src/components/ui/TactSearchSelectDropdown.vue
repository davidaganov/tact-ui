<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from "vue"
import { PopoverContent, PopoverPortal } from "reka-ui"
import { useEventListener, useResizeObserver } from "@vueuse/core"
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
    selectedValues?: string[]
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
    selectedValues: undefined,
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

const selected = computed(() => new Set(props.selectedValues ?? [props.modelValue]))
const scroll = ref<InstanceType<typeof TactScrollBlock> | null>(null)
const viewport = computed(() => scroll.value?.contentElement())
const scrollTop = ref(0)
const rowHeight = ref(0)
const virtual = computed(() => filteredOptions.value.length > 100)
const hasDescriptions = computed(
  () => virtual.value && filteredOptions.value.some((option) => option.description)
)
const measure = () => {
  const row = listRef.value?.querySelector<HTMLElement>('[role="option"]')
  if (row?.offsetHeight) rowHeight.value = row.offsetHeight
}
useResizeObserver(() => listRef.value?.querySelector<HTMLElement>('[role="option"]'), measure)
useEventListener(
  viewport,
  "scroll",
  () => {
    scrollTop.value = viewport.value?.scrollTop ?? 0
  },
  { passive: true }
)
// Keep the active descendant mounted even if the user scrolls away from it.
const rows = computed(() => {
  const list = filteredOptions.value
  const start =
    virtual.value && rowHeight.value
      ? Math.max(0, Math.floor(scrollTop.value / rowHeight.value) - 5)
      : 0
  const end = virtual.value ? Math.min(list.length, start + 24) : list.length
  const indices = Array.from({ length: Math.max(0, end - start) }, (_, offset) => start + offset)
  const active = highlightedIndex.value
  if (active >= 0 && active < list.length && (active < start || active >= end)) indices.push(active)
  return indices.map((index) => ({ index, opt: list[index] }))
})
const optionId = (index: number) => `${listboxId}-${index}`
const activeOptionId = computed(() =>
  filteredOptions.value[highlightedIndex.value] ? optionId(highlightedIndex.value) : undefined
)

const highlight = (index: number) => {
  highlightedIndex.value = index
}

const scrollToHighlighted = () => {
  nextTick(async () => {
    measure()
    await nextTick()
    listRef.value
      ?.querySelector<HTMLElement>("[data-highlighted]")
      ?.scrollIntoView?.({ block: "nearest" })
  })
}

const handleBoundary = (event: KeyboardEvent) => {
  if (event.isComposing || event.shiftKey || search.value) return
  event.preventDefault()
  jump(event.key === "End")
}
const jump = (end: boolean) => {
  highlight(end ? Math.max(0, filteredOptions.value.length - 1) : 0)
  scrollToHighlighted()
}
const moveHighlight = (step: number) => {
  const count = filteredOptions.value.length
  if (!count) return
  highlight((highlightedIndex.value + step + count) % count)
  scrollToHighlighted()
}

const handleSelect = (opt: SearchSelectOption) => {
  emit("select", opt)
  if (props.selectedValues) focusSearchInput()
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
  jump(false)
  if (props.isOpen) emit("search", query)
})

// Server results replace the list without a new query, so the old index may point past its end
watch(
  () => filteredOptions.value.length,
  (count) => {
    if (highlightedIndex.value >= count) jump(false)
    nextTick(measure)
  }
)

// The list appears later than `isOpen` changes, and on the first opening even later than that
watch(listRef, (list) => {
  if (list) scrollToHighlighted()
})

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
        props.options.findIndex((opt) => selected.value.has(opt.value))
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
      class="border-border-200 bg-surface data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 z-(--ui-z-popover) flex max-h-[min(260px,var(--reka-popper-available-height))] w-(--reka-popper-anchor-width) min-w-[min(11rem,var(--reka-popper-available-width,100dvw))] flex-col overflow-hidden rounded-(--ui-dropdown-radius) border shadow-(--ui-elevation-overlay)"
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
          @keydown.home="handleBoundary"
          @keydown.end="handleBoundary"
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
        ref="scroll"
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
            :class="virtual ? 'relative' : 'flex flex-col gap-0.5'"
            :style="
              virtual && rowHeight
                ? { height: filteredOptions.length * rowHeight + 'px' }
                : undefined
            "
            :aria-multiselectable="props.selectedValues ? true : undefined"
            role="listbox"
            :aria-label="props.label"
          >
            <div
              v-for="{ opt, index } in rows"
              :aria-setsize="virtual ? filteredOptions.length : undefined"
              :aria-posinset="virtual ? index + 1 : undefined"
              :style="
                virtual && rowHeight
                  ? { position: 'absolute', insetInline: 0, top: index * rowHeight + 'px' }
                  : undefined
              "
              :id="optionId(index)"
              :key="opt.value"
              class="data-highlighted:bg-primary-50 flex min-w-0 cursor-pointer items-center justify-between gap-2 rounded-[max(0px,calc(var(--ui-dropdown-radius)-4px))] px-2.5 py-2 transition-colors"
              :class="[
                selected.has(opt.value) && 'text-fg font-medium',
                virtual &&
                  (hasDescriptions
                    ? 'h-[calc(var(--ui-control-h-md)+1rem)]'
                    : 'h-(--ui-control-h-md)')
              ]"
              @mousedown.prevent
              role="option"
              :aria-selected="selected.has(opt.value)"
              :data-highlighted="index === highlightedIndex ? '' : undefined"
              @click="() => handleSelect(opt)"
              @pointermove="() => highlight(index)"
            >
              <div class="flex min-w-0 flex-1 flex-col gap-0.5">
                <div class="flex min-w-0 items-center gap-2">
                  <span
                    v-if="opt.swatchHex"
                    class="border-border-200 size-3.5 shrink-0 rounded-xs border"
                    :style="{ backgroundColor: opt.swatchHex }"
                  />
                  <span
                    class="min-w-0 truncate text-xs font-medium"
                    :title="opt.label"
                  >
                    {{ opt.label }}
                  </span>
                </div>
                <span
                  v-if="opt.description"
                  class="text-fg-500 truncate text-[11px]"
                >
                  {{ opt.description }}
                </span>
              </div>

              <tact-icon
                v-if="selected.has(opt.value)"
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
