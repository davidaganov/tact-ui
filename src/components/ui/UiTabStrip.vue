<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue"
import { useResizeObserver } from "@vueuse/core"
import { cn } from "../../lib/cn"
import type { TabStripOption, TabStripRounded, TabStripSize } from "../../types"
import UiIcon from "./UiIcon.vue"

const SIZE_MAP: Record<
  TabStripSize,
  { container: string; tab: string; inset: string; insetVar: string }
> = {
  sm: {
    container: "h-(--ui-control-h-sm) p-(--ui-control-inset-sm)",
    tab: "px-(--ui-control-px-sm) text-xs",
    inset: "inset-y-(--ui-control-inset-sm)",
    insetVar: "--ui-control-inset-sm"
  },
  md: {
    container: "h-(--ui-control-h-md) p-(--ui-control-inset-md)",
    tab: "px-(--ui-control-px-md) text-sm",
    inset: "inset-y-(--ui-control-inset-md)",
    insetVar: "--ui-control-inset-md"
  }
}

const ROUNDED_MAP: Record<TabStripRounded, { container: string; outerVar: string }> = {
  xs: { container: "rounded-xs", outerVar: "var(--ui-radius-xs)" },
  sm: { container: "rounded-sm", outerVar: "var(--ui-radius-sm)" },
  md: { container: "rounded-md", outerVar: "var(--ui-radius-md)" },
  lg: { container: "rounded-lg", outerVar: "var(--ui-radius-lg)" },
  full: { container: "rounded-full", outerVar: "9999px" }
}

const props = withDefaults(
  defineProps<{
    modelValue: string
    options: TabStripOption[]
    fullWidth?: boolean
    rounded?: TabStripRounded
    size?: TabStripSize
  }>(),
  {
    fullWidth: false,
    rounded: "full",
    size: "sm"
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

const roundedConfig = computed(() => ROUNDED_MAP[props.rounded])
const sizeConfig = computed(() => SIZE_MAP[props.size])
const innerRadius = computed(() =>
  props.rounded === "full" ? "9999px" : roundedConfig.value.outerVar
)
const outerRadius = computed(() =>
  props.rounded === "full"
    ? "9999px"
    : `min(calc(${roundedConfig.value.outerVar} * 9999), calc(${roundedConfig.value.outerVar} + var(${sizeConfig.value.insetVar})))`
)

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
  () => [activeIndex.value, props.options.length, props.fullWidth, props.size],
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
        'border-border-200 bg-surface-200 relative isolate items-center border',
        sizeConfig.container,
        roundedConfig.container,
        props.fullWidth ? 'flex w-full' : 'inline-flex w-fit'
      )
    "
    :style="{ borderRadius: outerRadius }"
  >
    <span
      aria-hidden="true"
      :class="
        cn(
          'bg-primary shadow-1 absolute left-0 z-0 transition-[transform,width] duration-200 ease-out',
          sizeConfig.inset
        )
      "
      :style="{ ...pillStyle, borderRadius: innerRadius }"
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
          'relative z-10 flex h-full cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors duration-200',
          sizeConfig.tab,
          props.fullWidth && 'min-w-0 flex-auto justify-center px-2.5',
          props.modelValue === option.value
            ? 'font-semibold text-(--ui-primary-on)'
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
