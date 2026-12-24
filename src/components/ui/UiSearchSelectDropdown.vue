<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue"
import { PopoverContent, PopoverPortal } from "reka-ui"
import { Check, Loader2, Search } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import type { SearchSelectOption } from "../../types"
import UiIcon from "./UiIcon.vue"
import UiInput from "./UiInput.vue"
import UiScrollBlock from "./UiScrollBlock.vue"

const props = withDefaults(
  defineProps<{
    modelValue: string
    isOpen: boolean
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
const searchInputRef = ref<InstanceType<typeof UiInput> | null>(null)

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

const handleSelect = (opt: SearchSelectOption) => {
  emit("select", opt)
}

const handleEnterKey = () => {
  if (filteredOptions.value.length > 0) {
    handleSelect(filteredOptions.value[0]!)
    return
  }

  if (props.allowCustom && search.value.trim()) {
    emit("custom-input", search.value)
  }
}

watch(search, (query) => {
  if (props.isOpen) {
    emit("search", query)
  }
})

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      search.value = ""
      emit("search", "")
      focusSearchInput()
    }
  }
)
</script>

<template>
  <popover-portal :to="props.portalTarget">
    <popover-content
      position-strategy="fixed"
      side="bottom"
      align="start"
      class="border-border-200 bg-surface data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 z-70 flex max-h-[min(260px,var(--reka-popper-available-height))] w-(--reka-popper-anchor-width) min-w-44 flex-col overflow-hidden rounded-md border shadow-lg"
      :data-testid="props.testId"
      :side-offset="4"
      :collision-padding="16"
      :avoid-collisions="true"
      :body-lock="false"
      @open-auto-focus.prevent="focusSearchInput"
    >
      <div class="border-border-100 shrink-0 border-b p-1.5">
        <ui-input
          ref="searchInputRef"
          v-model="search"
          size="sm"
          :placeholder="resolvedSearchPlaceholder"
          :leading-icon="Search"
          @keydown.enter.prevent="handleEnterKey"
        >
          <template
            v-if="props.loading"
            #trailing
          >
            <ui-icon
              class="text-primary animate-spin"
              :icon="Loader2"
              :size="14"
            />
          </template>
        </ui-input>
      </div>

      <ui-scroll-block
        class="search-select-scroll min-h-0 flex-1"
        :offset-x="6"
      >
        <div class="grid gap-0.5 p-1 text-sm">
          <div
            v-if="props.loading && !props.options.length"
            class="text-fg-400 flex items-center justify-center gap-2 py-4 text-xs"
          >
            <ui-icon
              class="animate-spin"
              :icon="Loader2"
              :size="14"
            />
            {{ messages.common.loading }}
          </div>

          <template v-else-if="filteredOptions.length > 0">
            <div
              v-for="opt in filteredOptions"
              :key="opt.value"
              class="hover:bg-primary-50 flex cursor-pointer items-center justify-between rounded-sm px-2.5 py-2 transition-colors"
              :class="opt.value === props.modelValue && 'bg-primary-50 text-primary font-medium'"
              @click="() => handleSelect(opt)"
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

              <ui-icon
                v-if="opt.value === props.modelValue"
                class="text-primary shrink-0"
                :icon="Check"
                :size="14"
              />
            </div>
          </template>

          <div
            v-else
            class="text-fg-400 px-2 py-3 text-center text-xs"
          >
            <p>{{ messages.common.noResults }}</p>
          </div>
        </div>
      </ui-scroll-block>
    </popover-content>
  </popover-portal>
</template>

<style scoped>
.search-select-scroll {
  max-height: calc(min(260px, var(--reka-popper-available-height, 260px)) - 52px);
}

.search-select-scroll :deep(.simplebar-wrapper),
.search-select-scroll :deep(.simplebar-mask),
.search-select-scroll :deep(.simplebar-content-wrapper) {
  max-height: inherit;
}
</style>
