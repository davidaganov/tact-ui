<script setup lang="ts" generic="T extends { value: string; display: string }">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from "vue"
import { PopoverAnchor, PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from "reka-ui"
import { Check, ChevronDown, Loader2, Search, X } from "@lucide/vue"
import { useFieldError } from "../../composables/useFieldError"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import type { UiParts } from "../../types"
import TactIcon from "./TactIcon.vue"

const SEARCH_DEBOUNCE_MS = 300
const LOAD_MORE_THRESHOLD_PX = 24

const generatedId = useId()
const { messages } = useUiKitConfig()

const code = defineModel<T | null>("code", { default: null })
const number = defineModel<string>("number", { default: "" })

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"PhoneInput">
    searchPlaceholder?: string
    codeTestId?: string
    numberTestId?: string
    numberName?: string
    id?: string
    label?: string
    placeholder?: string
    options: T[]
    loading?: boolean
    /** Shows `options` as they are: the parent filters them in response to `search` */
    serverFilter?: boolean
    hasMore?: boolean
    disabled?: boolean
    codeError?: string
    numberError?: string
  }>(),
  {
    ui: undefined,
    searchPlaceholder: undefined,
    codeTestId: undefined,
    numberTestId: undefined,
    numberName: undefined,
    id: undefined,
    label: undefined,
    placeholder: undefined,
    loading: false,
    serverFilter: false,
    hasMore: false,
    disabled: false,
    codeError: undefined,
    numberError: undefined
  }
)
const part = useUiParts("PhoneInput", props)

const emit = defineEmits<{
  search: [query: string]
  loadMore: []
}>()

const searchInputRef = ref<HTMLInputElement | null>(null)
const isOpen = ref(false)
const searchQuery = ref("")

let searchTimer: ReturnType<typeof setTimeout> | null = null

const phone = computed({
  get: () => ({ code: code.value, number: number.value }),
  set: (value) => {
    code.value = value.code
    number.value = value.number
  }
})
const { controlId, fieldAttrs } = useFormControl(phone, {
  id: () => props.id,
  isEmpty: () => !code.value || !number.value.trim()
})
const resolvedId = computed(() => controlId.value ?? generatedId)
const resolvedError = computed(() => props.numberError || props.codeError || "")
const { errorId, errorAttrs, isInvalid } = useFieldError(
  resolvedId,
  resolvedError,
  () => fieldAttrs.value["aria-describedby"]
)

const resolvedCode = computed<T | null>(() => code.value ?? props.options[0] ?? null)

watch(
  () => props.options,
  (opts) => {
    if (!code.value && opts.length > 0) {
      code.value = opts[0]!
    }
  },
  { immediate: true }
)

const dialCodeText = computed(() => {
  const display = resolvedCode.value?.display.trim() ?? ""
  const displayCode = display.match(/\+\d+/)?.[0]
  if (displayCode) return displayCode
  const valueCode = resolvedCode.value?.value.trim().match(/^\+?(\d+)(?:_|$)/)?.[1]
  return valueCode ? `+${valueCode}` : display.split(/\s+/)[0] || "+"
})

const filteredOptions = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (props.serverFilter || !q) return props.options
  return props.options.filter(
    (opt) => opt.display.toLowerCase().includes(q) || String(opt.value).toLowerCase().includes(q)
  )
})

const triggerSearch = (query: string) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    emit("search", query.trim())
  }, SEARCH_DEBOUNCE_MS)
}

const handleSearchInput = (event: Event) => {
  const value = (event.target as HTMLInputElement).value
  searchQuery.value = value
  triggerSearch(value)
}

const clearSearch = () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = null
  searchQuery.value = ""
  emit("search", "")
  searchInputRef.value?.focus()
}

const handleOpenChange = (open: boolean) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = null
  isOpen.value = open
  if (open) {
    initFocusModality()
    if (searchQuery.value) {
      searchQuery.value = ""
      emit("search", "")
    }
    nextTick(() => {
      searchInputRef.value?.focus()
    })
  }
}

const handleSelectCode = (option: T) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = null
  code.value = option
  isOpen.value = false
}

const handleNumberInput = (event: Event) => {
  number.value = (event.target as HTMLInputElement).value
}

const handleListScroll = (event: Event) => {
  if (!props.hasMore || props.loading) return
  const target = event.target as HTMLElement
  if (target.scrollTop + target.clientHeight >= target.scrollHeight - LOAD_MORE_THRESHOLD_PX) {
    emit("loadMore")
  }
}

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<template>
  <div :class="part('root', 'flex min-w-0 flex-col gap-1.5')">
    <label
      v-if="props.label"
      :class="part('label', 'text-body-sm font-semibold leading-none text-fg-500')"
      :for="resolvedId"
    >
      {{ props.label }}
    </label>

    <popover-root
      :open="isOpen"
      @update:open="handleOpenChange"
    >
      <popover-anchor as-child>
        <div
          :class="
            cn(
              'flex h-(--ui-input-height-md) min-w-0 items-center rounded-(--ui-input-radius) border bg-(--ui-input-bg) transition-[border-color,box-shadow] duration-fast',
              props.disabled
                ? 'cursor-not-allowed border-border-200 opacity-50'
                : isInvalid
                  ? 'border-danger bg-danger-light focus-within:border-danger focus-within:ring-2 focus-within:ring-danger/20'
                  : isOpen
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-border-200 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20'
            )
          "
        >
          <popover-trigger as-child>
            <button
              type="button"
              class="flex h-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-s-[max(0px,calc(var(--ui-input-radius)-1px))] border-e border-border-200 px-(--ui-control-px-md) text-sm leading-none font-medium text-fg transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset disabled:cursor-not-allowed"
              :disabled="props.disabled"
              :title="code?.display || messages.common.select"
              :data-testid="props.codeTestId"
            >
              <span class="min-w-[4ch] text-center tabular-nums">
                {{ dialCodeText }}
              </span>
              <tact-icon
                class="shrink-0 text-fg-400 transition-transform duration-150"
                :class="isOpen ? 'rotate-180' : ''"
                :icon="ChevronDown"
                :size="14"
              />
            </button>
          </popover-trigger>

          <input
            v-bind="{ ...fieldAttrs, ...errorAttrs }"
            type="tel"
            inputmode="tel"
            autocomplete="tel-national"
            :name="props.numberName"
            :data-testid="props.numberTestId"
            :class="
              part(
                'input',
                'h-full min-w-0 flex-1 rounded-e-[max(0px,calc(var(--ui-input-radius)-1px))] bg-transparent px-(--ui-control-px-md) text-sm ios-field-text leading-none text-fg outline-none placeholder:text-fg-500 disabled:cursor-not-allowed'
              )
            "
            :value="number"
            :placeholder="props.placeholder ?? ''"
            :disabled="props.disabled"
            :id="resolvedId"
            @input="handleNumberInput"
          />
        </div>
      </popover-anchor>

      <popover-portal>
        <popover-content
          data-ui-panel="dropdown"
          side="bottom"
          align="start"
          avoid-collisions
          :class="
            part(
              'content',
              'z-(--ui-z-popover) w-(--reka-popover-trigger-width) max-w-(--reka-popover-content-available-width) overflow-hidden rounded-(--ui-dropdown-radius) border border-border-200 bg-surface shadow-3 outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95'
            )
          "
          :side-offset="4"
          @close-auto-focus="preventPointerCloseAutoFocus"
        >
          <div class="flex items-center gap-2 border-b border-border-100 px-3 py-2">
            <tact-icon
              class="shrink-0 text-fg-400"
              :icon="Search"
              :size="14"
            />
            <input
              type="text"
              class="min-w-0 flex-1 bg-transparent text-sm ios-field-text text-fg outline-none placeholder:text-fg-500"
              :value="searchQuery"
              :placeholder="props.searchPlaceholder ?? messages.common.search"
              :aria-label="props.searchPlaceholder ?? messages.common.search"
              ref="searchInputRef"
              @input="handleSearchInput"
              @keydown.enter.prevent="filteredOptions[0] && handleSelectCode(filteredOptions[0])"
            />
            <button
              v-if="searchQuery"
              type="button"
              class="flex size-(--ui-control-h-xxs) shrink-0 cursor-pointer items-center justify-center rounded-xs text-fg-500 hover:bg-surface-100 hover:text-fg focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              :aria-label="messages.common.clear"
              @click="clearSearch"
            >
              <tact-icon
                :icon="X"
                :size="12"
              />
            </button>
          </div>

          <div
            class="max-h-56 overflow-y-auto p-1"
            @scroll="handleListScroll"
          >
            <template v-if="filteredOptions.length > 0">
              <button
                v-for="opt in filteredOptions"
                type="button"
                class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xs px-2.5 py-2 text-start text-sm transition-colors hover:bg-primary-50"
                :class="
                  opt.value === resolvedCode?.value
                    ? 'bg-primary-50 font-semibold text-fg'
                    : 'text-fg'
                "
                :key="opt.value"
                @click="handleSelectCode(opt)"
              >
                <span class="truncate">{{ opt.display }}</span>
                <tact-icon
                  v-if="opt.value === resolvedCode?.value"
                  class="shrink-0 text-primary"
                  :icon="Check"
                  :size="14"
                />
              </button>
            </template>

            <div
              v-if="props.loading"
              class="flex items-center justify-center gap-2 py-3 text-xs text-fg-500"
            >
              <tact-icon
                class="animate-spin text-primary"
                :icon="Loader2"
                :size="14"
              />
              <span>{{ messages.common.loading }}</span>
            </div>

            <p
              v-else-if="filteredOptions.length === 0"
              class="py-4 text-center text-xs text-fg-500"
            >
              {{ messages.common.noResults }}
            </p>
          </div>
        </popover-content>
      </popover-portal>
    </popover-root>

    <p
      v-if="resolvedError"
      :id="errorId"
      :class="part('error', 'text-xs leading-snug text-danger-ink')"
    >
      {{ resolvedError }}
    </p>
  </div>
</template>
