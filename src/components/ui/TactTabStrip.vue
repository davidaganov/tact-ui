<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue"
import { useResizeObserver } from "@vueuse/core"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import type {
  TabStripOption,
  TabStripRounded,
  TabStripSize,
  TabStripVariant,
  UiParts
} from "../../types"
import TactIcon from "./TactIcon.vue"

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
    ui?: UiParts<"TabStrip">
    modelValue: string
    options: TabStripOption[]
    fullWidth?: boolean
    variant?: TabStripVariant
    rounded?: TabStripRounded
    size?: TabStripSize
  }>(),
  {
    ui: undefined,
    fullWidth: false,
    variant: undefined,
    rounded: undefined,
    size: undefined
  }
)

const emit = defineEmits<{
  "update:modelValue": [value: string]
}>()

const { components } = useUiKitConfig()
const part = useUiParts("TabStrip", props)

const resolvedVariant = computed<TabStripVariant>(
  () => props.variant ?? components.value.TabStrip?.variant ?? "pill"
)
const resolvedRounded = computed<TabStripRounded>(
  () => props.rounded ?? components.value.TabStrip?.rounded ?? "full"
)
const resolvedSize = computed<TabStripSize>(
  () => props.size ?? components.value.TabStrip?.size ?? "sm"
)

const containerRef = ref<HTMLElement | null>(null)
const tabRefs = ref<HTMLElement[]>([])
// `null` until the tabs can be measured, so never in server-rendered HTML. Without the pill the
// selected tab has the same background itself, otherwise its light text would be unreadable.
const pillStyle = ref<{ transform: string; width: string } | null>(null)

const roundedConfig = computed(() => ROUNDED_MAP[resolvedRounded.value])
const sizeConfig = computed(() => SIZE_MAP[resolvedSize.value])
const isUnderline = computed(() => resolvedVariant.value === "underline")
const innerRadius = computed(() =>
  isUnderline.value
    ? "9999px"
    : resolvedRounded.value === "full"
      ? "9999px"
      : roundedConfig.value.outerVar
)
const outerRadius = computed(() =>
  isUnderline.value
    ? "0px"
    : resolvedRounded.value === "full"
      ? "9999px"
      : `min(calc(${roundedConfig.value.outerVar} * 9999), calc(${roundedConfig.value.outerVar} + var(${sizeConfig.value.insetVar})))`
)

const containerVariantClasses = computed(() => {
  switch (resolvedVariant.value) {
    case "segmented":
      return "border-border-200 bg-surface-200 border"
    case "underline":
      return "border-border-200 border-b bg-transparent p-0"
    case "subtle":
      return "border border-transparent bg-transparent"
    case "pill":
    default:
      return "border-border-200 bg-surface-200 border"
  }
})

const indicatorVariantClasses = computed(() => {
  switch (resolvedVariant.value) {
    case "segmented":
      return cn(sizeConfig.value.inset, "border-border-200 bg-surface shadow-1 border")
    case "underline":
      return "bottom-0 h-0.5 bg-primary"
    case "subtle":
      return cn(sizeConfig.value.inset, "bg-primary-100")
    case "pill":
    default:
      return cn(sizeConfig.value.inset, "bg-primary shadow-1")
  }
})

const activeTabClasses = computed(() => {
  switch (resolvedVariant.value) {
    case "segmented":
      return "font-semibold text-fg"
    case "underline":
    case "subtle":
      return "font-semibold text-primary-500"
    case "pill":
    default:
      return "font-semibold text-(--ui-primary-on)"
  }
})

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
  // The width is 0 while the strip is hidden
  pillStyle.value = el?.offsetWidth
    ? { transform: `translateX(${el.offsetLeft}px)`, width: `${el.offsetWidth}px` }
    : null
}

const handleSelect = (value: string) => {
  emit("update:modelValue", value)
}

const handleKeydown = (event: KeyboardEvent, index: number) => {
  const last = props.options.length - 1
  const isRtl =
    containerRef.value !== null && getComputedStyle(containerRef.value).direction === "rtl"
  const forward = isRtl ? "ArrowLeft" : "ArrowRight"
  const backward = isRtl ? "ArrowRight" : "ArrowLeft"

  let next: number
  if (event.key === forward) next = index === last ? 0 : index + 1
  else if (event.key === backward) next = index === 0 ? last : index - 1
  else if (event.key === "Home") next = 0
  else if (event.key === "End") next = last
  else return

  event.preventDefault()
  tabRefs.value[next]?.focus()
  handleSelect(props.options[next]!.value)
}

watch(
  () => [
    activeIndex.value,
    props.options.length,
    props.fullWidth,
    resolvedSize.value,
    resolvedVariant.value
  ],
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
      part(
        'root',
        'relative isolate items-center',
        sizeConfig.container,
        containerVariantClasses,
        !isUnderline && roundedConfig.container,
        props.fullWidth ? 'flex w-full' : 'inline-flex w-fit'
      )
    "
    :style="{ borderRadius: outerRadius }"
  >
    <span
      v-if="pillStyle"
      aria-hidden="true"
      :class="
        part(
          'indicator',
          'absolute left-0 z-0 transition-[transform,width] duration-200 ease-out',
          indicatorVariantClasses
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
      :title="option.title"
      :aria-label="!option.label && option.title ? option.title : undefined"
      :aria-selected="props.modelValue === option.value"
      :tabindex="idx === activeIndex ? 0 : -1"
      :class="
        part(
          'tab',
          'relative z-10 flex h-full cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors duration-200',
          sizeConfig.tab,
          props.fullWidth && 'min-w-0 flex-auto justify-center px-2.5',
          props.modelValue === option.value
            ? [
                activeTabClasses,
                !pillStyle &&
                  (resolvedVariant === "segmented"
                    ? "border-border-200 bg-surface shadow-1 border"
                    : resolvedVariant === "subtle"
                      ? "bg-primary-100"
                      : resolvedVariant === "pill"
                        ? "bg-primary shadow-1"
                        : "")
              ]
            : 'text-fg-700 hover:text-fg font-medium'
        )
      "
      :style="{ borderRadius: innerRadius }"
      @click="() => handleSelect(option.value)"
      @keydown="(event) => handleKeydown(event, idx)"
    >
      <tact-icon
        v-if="option.icon"
        :icon="option.icon"
        :size="14"
      />
      <span v-if="option.label">{{ option.label }}</span>
      <span
        v-if="option.badge !== undefined && option.badge !== ''"
        class="font-mono text-[10px] leading-none tabular-nums opacity-80"
      >
        {{ option.badge }}
      </span>
      <span
        v-if="option.dot"
        class="bg-warning size-1.5 shrink-0 rounded-full"
      />
    </button>
  </div>
</template>
