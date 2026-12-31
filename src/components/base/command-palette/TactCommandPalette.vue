<script setup lang="ts" generic="T extends CommandPaletteDisplayItem">
import {
  type ComponentPublicInstance,
  computed,
  nextTick,
  onBeforeUpdate,
  ref,
  useId,
  watch
} from "vue"
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  VisuallyHidden
} from "reka-ui"
import { useEventListener } from "@vueuse/core"
import { Search, SearchX, X } from "@lucide/vue"
import { useDocumentScrollLock } from "../../../composables/useDocumentScrollLock"
import { useModalLayer } from "../../../composables/useModalLayer"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { useUiParts } from "../../../composables/useUiParts"
import { isToastInteraction } from "../../../lib/toastRegion"
import type {
  CommandPaletteDisplayGroup,
  CommandPaletteDisplayItem,
  CommandPaletteLabels,
  CommandPaletteSize,
  UiParts
} from "../../../types"
import TactIcon from "../../ui/TactIcon.vue"
import TactScrollBlock from "../../ui/TactScrollBlock.vue"
import TactSpinner from "../../ui/TactSpinner.vue"
import TactCommandPaletteItem from "./TactCommandPaletteItem.vue"

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"CommandPalette">
    labels: CommandPaletteLabels
    items: readonly T[]
    groupedItems: readonly CommandPaletteDisplayGroup<T>[]
    backdrop?: "dim" | "blur"
    size?: CommandPaletteSize
    enabled?: boolean
    loading?: boolean
    testId?: string
    inputTestId?: string
  }>(),
  {
    ui: undefined,
    backdrop: undefined,
    size: undefined,
    enabled: true,
    testId: undefined,
    inputTestId: undefined
  }
)

const { components } = useUiKitConfig()
const part = useUiParts("CommandPalette", props)
const backdrop = computed(
  () => props.backdrop ?? components.value.CommandPalette?.backdrop ?? "blur"
)
const size = computed<CommandPaletteSize>(
  () => props.size ?? components.value.CommandPalette?.size ?? "md"
)

const isOpen = defineModel<boolean>("open", { required: true })
const query = defineModel<string>("query", { required: true })
const selectedIndex = defineModel<number>("selectedIndex", { required: true })

const emit = defineEmits<{
  toggle: []
  navigateUp: []
  navigateDown: []
  select: [item: T]
  selectCurrent: []
}>()

useDocumentScrollLock(isOpen)
const layerStyle = useModalLayer(isOpen)

const listboxId = useId()
const optionId = (index: number) => `${listboxId}-${index}`

const inputRef = ref<HTMLInputElement | null>(null)
const itemRefs = ref<Array<HTMLElement | null>>([])
const isKeyboardNavigating = ref(false)

const resolveHtmlElement = (el: Element | ComponentPublicInstance | null): HTMLElement | null => {
  if (!el) return null
  if (el instanceof HTMLElement) return el
  if ("$el" in el && el.$el instanceof HTMLElement) return el.$el
  return null
}

const setItemRef = (el: Element | ComponentPublicInstance | null, index: number) => {
  itemRefs.value[index] = resolveHtmlElement(el)
}

const scrollActiveIntoView = () => {
  nextTick(() => {
    const activeEl = itemRefs.value[selectedIndex.value]
    if (activeEl) {
      activeEl.scrollIntoView({ block: "nearest" })
    }
    if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(() => {
        isKeyboardNavigating.value = false
      })
    } else {
      isKeyboardNavigating.value = false
    }
  })
}

const onKeydown = (e: KeyboardEvent) => {
  // An input method editor uses the same keys to pick a candidate
  if (e.isComposing) return
  if (e.key === "ArrowDown") {
    e.preventDefault()
    isKeyboardNavigating.value = true
    emit("navigateDown")
    scrollActiveIntoView()
  } else if (e.key === "ArrowUp") {
    e.preventDefault()
    isKeyboardNavigating.value = true
    emit("navigateUp")
    scrollActiveIntoView()
  } else if (e.key === "Enter" && e.target === inputRef.value) {
    e.preventDefault()
    emit("selectCurrent")
  }
}

const handleGlobalKeydown = (e: KeyboardEvent) => {
  if (!props.enabled) return
  if ((e.ctrlKey || e.metaKey) && (e.code === "KeyK" || e.key.toLowerCase() === "k")) {
    e.preventDefault()
    emit("toggle")
  }
}

const handleInteractOutside = (event: Event) => {
  if (isToastInteraction(event)) event.preventDefault()
}

const handleItemHover = (index: number) => {
  if (isKeyboardNavigating.value) return
  if (selectedIndex.value !== index) {
    selectedIndex.value = index
  }
}

const handleSelectItem = (item: T) => {
  emit("select", item)
}

const clearQuery = () => {
  query.value = ""
  inputRef.value?.focus()
}

watch(isOpen, async (val) => {
  if (val) {
    await nextTick()
    inputRef.value?.focus()
  }
})

onBeforeUpdate(() => {
  itemRefs.value = []
})

if (typeof window !== "undefined") {
  useEventListener(window, "keydown", handleGlobalKeydown)
}
</script>

<template>
  <dialog-root v-model:open="isOpen">
    <dialog-portal>
      <dialog-overlay
        :class="
          part(
            'overlay',
            'fixed inset-0 z-[max(var(--ui-z-preview),var(--ui-z-layer,0))] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:duration-(--ui-dur) data-[state=closed]:duration-(--ui-dur-fast)',
            backdrop === 'blur' ? 'bg-black/55 backdrop-blur-sm' : 'bg-black/35'
          )
        "
        :style="layerStyle"
      />

      <dialog-content
        as-child
        @interact-outside="handleInteractOutside"
      >
        <div
          :class="
            part(
              'panel',
              'fixed left-1/2 top-4 sm:top-[12%] md:top-[14%] z-[max(var(--ui-z-preview),var(--ui-z-layer,0))] flex max-h-[calc(100dvh-2rem)] sm:max-h-[calc(86dvh-1rem)] md:max-h-[calc(84dvh-1rem)] w-[calc(100%-2rem)] -translate-x-1/2 flex-col overflow-hidden rounded-(--ui-dialog-radius) border border-border-200 bg-surface shadow-4 outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[state=open]:duration-(--ui-dur) data-[state=closed]:duration-(--ui-dur-fast)',
              size === 'lg' ? 'max-w-2xl' : 'max-w-xl'
            )
          "
          :style="layerStyle"
          role="dialog"
          aria-modal="true"
          data-ui-modal
          data-ui-panel="dialog"
          :data-testid="props.testId"
          @keydown="onKeydown"
        >
          <visually-hidden>
            <dialog-title>{{ props.labels.title }}</dialog-title>
            <dialog-description>
              {{ props.labels.description }}
            </dialog-description>
          </visually-hidden>

          <div
            :class="
              part(
                'search',
                'flex shrink-0 items-center gap-2.5 border-b border-border-100 px-3.5 py-2.5'
              )
            "
          >
            <tact-icon
              class="shrink-0 text-fg-400"
              :icon="Search"
              :size="16"
            />

            <input
              v-model="query"
              type="text"
              :class="
                part(
                  'input',
                  'h-(--ui-control-h-xs) w-full bg-transparent text-sm ios-field-text text-fg placeholder:text-fg-500 focus:outline-none'
                )
              "
              role="combobox"
              aria-autocomplete="list"
              :aria-activedescendant="props.items.length ? optionId(selectedIndex) : undefined"
              :aria-controls="props.items.length ? listboxId : undefined"
              :aria-label="props.labels.title"
              :placeholder="props.labels.placeholder"
              :aria-expanded="isOpen"
              :data-testid="props.inputTestId"
              ref="inputRef"
            />

            <tact-spinner
              v-if="props.loading"
              :size="14"
            />

            <button
              v-if="query"
              type="button"
              class="flex size-(--ui-control-h-xxs) cursor-pointer items-center justify-center rounded-(--ui-button-radius) text-fg-500 transition-colors hover:bg-surface-100 hover:text-fg focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              :aria-label="props.labels.clear"
              :title="props.labels.clear"
              @click="clearQuery"
            >
              <tact-icon
                :icon="X"
                :size="14"
              />
            </button>

            <kbd
              class="rounded-xs border border-border-200 bg-surface-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-fg-500"
            >
              Esc
            </kbd>
          </div>

          <tact-scroll-block
            class="min-h-0 max-h-[min(28rem,60dvh)] flex-1"
            type="hover"
          >
            <div
              :id="listboxId"
              :class="part('results', 'flex flex-col px-2 py-2')"
              :role="props.items.length ? 'listbox' : undefined"
              :aria-label="props.items.length ? props.labels.title : undefined"
            >
              <div
                v-if="props.items.length === 0"
                class="flex flex-col items-center justify-center gap-1.5 px-4 py-10 text-center text-fg-500"
              >
                <tact-icon
                  class="text-fg-300"
                  :icon="SearchX"
                  :size="24"
                />
                <p class="text-sm font-medium text-fg-700">
                  {{
                    !query.trim()
                      ? (props.labels.emptyTitle ?? props.labels.noResultsTitle)
                      : props.labels.noResultsTitle
                  }}
                </p>
                <p class="text-xs text-fg-500">
                  {{
                    !query.trim()
                      ? (props.labels.emptyDescription ?? props.labels.noResultsDescription)
                      : props.labels.noResultsDescription
                  }}
                </p>
              </div>

              <div
                v-for="(group, groupIndex) in props.groupedItems.filter(
                  (group) => group.items.length
                )"
                class="flex flex-col gap-0.5"
                role="group"
                :aria-label="group.category"
                :class="groupIndex > 0 ? 'mt-2 border-t border-border-100 pt-2' : ''"
                :key="group.category"
              >
                <div
                  aria-hidden="true"
                  class="px-2.5 pb-1 text-[11px] font-medium text-fg-500"
                >
                  {{ group.category }}
                </div>

                <tact-command-palette-item
                  v-for="entry in group.items"
                  :id="optionId(entry.index)"
                  :item="entry.item"
                  :query="query"
                  :active="entry.index === selectedIndex"
                  :key="entry.item.id"
                  :ref="(el) => setItemRef(el, entry.index)"
                  @select="handleSelectItem(entry.item)"
                  @hover="handleItemHover(entry.index)"
                />
              </div>
            </div>
          </tact-scroll-block>

          <div
            :class="
              part(
                'footer',
                'flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border-100 bg-surface-50 px-3.5 py-2 text-[11px] text-fg-500'
              )
            "
          >
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span class="flex items-center gap-1">
                <kbd
                  class="rounded-xs border border-border-200 bg-surface px-1 py-0.5 font-mono text-[10px]"
                >
                  ↑
                </kbd>
                <kbd
                  class="rounded-xs border border-border-200 bg-surface px-1 py-0.5 font-mono text-[10px]"
                >
                  ↓
                </kbd>
                {{ props.labels.hintNavigate }}
              </span>
              <span class="flex items-center gap-1">
                <kbd
                  class="rounded-xs border border-border-200 bg-surface px-1 py-0.5 font-mono text-[10px]"
                >
                  ↵
                </kbd>
                {{ props.labels.hintSelect }}
              </span>
              <span class="flex items-center gap-1">
                <kbd
                  class="rounded-xs border border-border-200 bg-surface px-1 py-0.5 font-mono text-[10px]"
                >
                  esc
                </kbd>
                {{ props.labels.hintClose }}
              </span>
            </div>

            <span>
              {{ props.items.length }}
              {{ props.items.length === 1 ? props.labels.itemSingular : props.labels.itemPlural }}
            </span>
          </div>
        </div>
      </dialog-content>
    </dialog-portal>
  </dialog-root>
</template>
