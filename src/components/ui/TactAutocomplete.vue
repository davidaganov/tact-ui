<script setup lang="ts">
import { computed, ref, useId, watch } from "vue"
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

const handleBlur = () => {
  open.value = false
  activeIndex.value = -1
  commit()
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.isComposing) return
  if (event.key === "ArrowDown") {
    event.preventDefault()
    open.value = true
    if (filtered.value.length) activeIndex.value = (activeIndex.value + 1) % filtered.value.length
  } else if (event.key === "ArrowUp") {
    event.preventDefault()
    open.value = true
    if (filtered.value.length) {
      activeIndex.value = (activeIndex.value - 1 + filtered.value.length) % filtered.value.length
    }
  } else if (event.key === "Enter") {
    if (open.value && activeIndex.value >= 0 && filtered.value[activeIndex.value]) {
      event.preventDefault()
      selectOption(filtered.value[activeIndex.value]!)
    } else {
      commit()
      open.value = false
    }
  } else if (event.key === "Escape") {
    open.value = false
    activeIndex.value = -1
  }
}
</script>
<template>
  <div class="relative w-full min-w-0">
    <tact-input
      v-model="query"
      role="combobox"
      :aria-expanded="open && filtered.length > 0"
      :aria-controls="listboxId"
      aria-autocomplete="list"
      :label="props.label"
      :placeholder="props.placeholder"
      :disabled="props.disabled"
      @focus="handleFocus"
      @blur="handleBlur"
      @input="open = true"
      @change="commit"
      @keydown="handleKeydown"
    />
    <div
      v-if="open && filtered.length"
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
            type="button"
            role="option"
            :aria-selected="suggestion === model"
            class="flex min-h-(--ui-control-h-sm) w-full cursor-pointer items-center rounded-[max(0px,calc(var(--ui-dropdown-radius)-4px))] px-2.5 text-start text-sm text-fg transition-colors hover:bg-surface-100"
            :class="idx === activeIndex ? 'bg-surface-100 font-medium' : ''"
            @mousedown.prevent="selectOption(suggestion)"
          >
            <span class="truncate">{{ suggestion }}</span>
          </button>
        </div>
      </tact-scroll-block>
    </div>
  </div>
</template>
