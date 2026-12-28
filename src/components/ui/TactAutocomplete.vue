<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef, watch } from "vue"
import TactInput from "./TactInput.vue"
import TactScrollBlock from "./TactScrollBlock.vue"

const props = defineProps<{
  label: string
  suggestions: readonly string[]
  placeholder?: string
  disabled?: boolean
}>()
const model = defineModel<string>({ default: "" })
const query = defineModel<string>("query", { default: "" })

const open = ref(false)
const activeIndex = ref(-1)
const listboxId = useId()
const optionId = (index: number) => `${listboxId}-${index}`
const list = useTemplateRef<HTMLElement>("list")

watch(
  model,
  (value) => {
    query.value = value
  },
  { immediate: true }
)

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return props.suggestions
  return props.suggestions.filter((item) => item.toLowerCase().includes(q))
})

const isExpanded = computed(() => open.value && filtered.value.length > 0)
const activeOption = computed(() =>
  isExpanded.value && filtered.value[activeIndex.value] !== undefined
    ? optionId(activeIndex.value)
    : undefined
)

const selectOption = (value: string) => {
  query.value = value
  model.value = value
  open.value = false
  activeIndex.value = -1
}

const commit = () => {
  model.value = query.value
}

const handleFocus = () => {
  if (!props.disabled) open.value = true
}

const close = () => {
  open.value = false
  activeIndex.value = -1
}

const handleBlur = () => {
  close()
  commit()
}

const handleInput = () => {
  open.value = true
  activeIndex.value = -1
}

const moveHighlight = async (step: 1 | -1) => {
  open.value = true
  const count = filtered.value.length
  if (!count) return
  const from = activeIndex.value < 0 && step < 0 ? 0 : activeIndex.value
  activeIndex.value = (from + step + count) % count
  await nextTick()
  list.value?.querySelector("[data-highlighted]")?.scrollIntoView({ block: "nearest" })
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.isComposing) return
  if (event.key === "ArrowDown") {
    event.preventDefault()
    void moveHighlight(1)
  } else if (event.key === "ArrowUp") {
    event.preventDefault()
    void moveHighlight(-1)
  } else if (event.key === "Enter") {
    if (open.value && activeIndex.value >= 0 && filtered.value[activeIndex.value]) {
      event.preventDefault()
      selectOption(filtered.value[activeIndex.value]!)
    } else {
      commit()
      open.value = false
    }
  } else if (event.key === "Escape" && isExpanded.value) {
    // The next Escape may close the dialog around the field
    event.stopPropagation()
    close()
  } else if (event.key === "Tab") {
    // The list has to be gone before the focus moves, otherwise it would land there and be lost
    close()
  }
}
</script>
<template>
  <div class="relative w-full min-w-0">
    <tact-input
      v-model="query"
      role="combobox"
      :aria-expanded="isExpanded"
      :aria-controls="listboxId"
      :aria-activedescendant="activeOption"
      aria-autocomplete="list"
      :label="props.label"
      :placeholder="props.placeholder"
      :disabled="props.disabled"
      @focus="handleFocus"
      @blur="handleBlur"
      @input="handleInput"
      @change="commit"
      @keydown="handleKeydown"
    />
    <div
      v-if="isExpanded"
      ref="list"
      :id="listboxId"
      role="listbox"
      :aria-label="props.label"
      class="border-border-200 bg-surface shadow-3 animate-in fade-in-0 zoom-in-95 absolute inset-x-0 top-full z-(--ui-z-popover) mt-1.5 overflow-hidden rounded-(--ui-dropdown-radius) border p-1 duration-150"
    >
      <tact-scroll-block
        class="max-h-52"
        type="hover"
      >
        <div class="space-y-0.5">
          <button
            v-for="(suggestion, idx) in filtered"
            :key="suggestion"
            :id="optionId(idx)"
            type="button"
            role="option"
            tabindex="-1"
            :data-highlighted="idx === activeIndex ? '' : undefined"
            :aria-selected="suggestion === model"
            class="flex min-h-(--ui-control-h-sm) w-full cursor-pointer items-center rounded-[max(0px,calc(var(--ui-dropdown-radius)-4px))] px-2.5 text-start text-sm text-fg transition-colors hover:bg-surface-100 data-highlighted:bg-surface-100 data-highlighted:font-medium"
            @mousedown.prevent="selectOption(suggestion)"
          >
            <span class="truncate">{{ suggestion }}</span>
          </button>
        </div>
      </tact-scroll-block>
    </div>
  </div>
</template>
