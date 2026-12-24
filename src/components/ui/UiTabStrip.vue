<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue"
import { useResizeObserver } from "@vueuse/core"
import { cn } from "../../lib/cn"
import type { TabStripOption, TabStripRounded } from "../../types"
import UiIcon from "./UiIcon.vue"

const ROUNDED_CLASSES: Record<TabStripRounded, { container: string; pill: string }> = {
  xs: { container: "rounded-xs", pill: "rounded-[2px]" },
  sm: { container: "rounded-sm", pill: "rounded-xs" },
  md: { container: "rounded-md", pill: "rounded-[6px]" },
  lg: { container: "rounded-lg", pill: "rounded-sm" },
  full: { container: "rounded-full", pill: "rounded-full" }
}

const props = withDefaults(
  defineProps<{
    modelValue: string
    options: TabStripOption[]
    fullWidth?: boolean
    rounded?: TabStripRounded
  }>(),
  {
    fullWidth: false,
    rounded: "full"
  }
)

const emit = defineEmits<{
  "update:modelValue": [value: string]
}>()

const containerRef = ref<HTMLElement | null>(null)
const tabRefs = ref<HTMLElement[]>([])
const pillStyle = ref<{ transform: string; width: string }>({
  transform: "translateX(0px)",
  width: "0px"
})

const roundedClasses = computed(() => ROUNDED_CLASSES[props.rounded])

const activeIndex = computed(() => {
  const idx = props.options.findIndex((option) => option.value === props.modelValue)
  return idx === -1 ? 0 : idx
})

const setTabRef = (el: unknown, idx: number) => {
  if (el instanceof HTMLElement) {
    tabRefs.value[idx] = el
  }
}

const updatePill = () => {
  const el = tabRefs.value[activeIndex.value]
  if (!el) return
  pillStyle.value = {
    transform: `translateX(${el.offsetLeft}px)`,
    width: `${el.offsetWidth}px`
  }
}

const handleSelect = (value: string) => {
  emit("update:modelValue", value)
}

watch(
  () => [activeIndex.value, props.options.length, props.fullWidth],
  () => {
    void nextTick(updatePill)
  },
  { flush: "post" }
)

onMounted(() => {
  void nextTick(updatePill)
})

useResizeObserver(containerRef, () => updatePill())
</script>

<template>
  <div
    ref="containerRef"
    role="tablist"
    :class="
      cn(
        'border-border-200 bg-surface-200 relative isolate h-9 items-center border p-1',
        roundedClasses.container,
        props.fullWidth ? 'flex w-full' : 'inline-flex w-fit'
      )
    "
  >
    <span
      aria-hidden="true"
      :class="
        cn(
          'bg-primary shadow-1 absolute inset-y-1 left-0 z-0 transition-[transform,width] duration-200 ease-out',
          roundedClasses.pill
        )
      "
      :style="pillStyle"
    />

    <button
      v-for="(option, idx) in props.options"
      :ref="(el) => setTabRef(el, idx)"
      :key="option.value"
      type="button"
      role="tab"
      :aria-selected="props.modelValue === option.value"
      :class="
        cn(
          'relative z-10 flex h-full cursor-pointer items-center gap-1.5 px-3 text-xs whitespace-nowrap transition-colors duration-200',
          props.fullWidth && 'flex-1 justify-center',
          props.modelValue === option.value
            ? 'font-semibold text-white'
            : 'text-fg-700 hover:text-fg font-medium'
        )
      "
      @click="() => handleSelect(option.value)"
    >
      <ui-icon
        v-if="option.icon"
        :icon="option.icon"
        :size="14"
      />
      {{ option.label }}
    </button>
  </div>
</template>
