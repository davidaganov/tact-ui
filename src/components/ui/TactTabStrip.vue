<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { useDevicePixelRatio, useResizeObserver } from "@vueuse/core"
import { useLiquidGlass } from "../../composables/useLiquidGlass"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import type {
  TabStripOption,
  TabStripRounded,
  TabStripSize,
  TabStripVariant,
  UiParts
} from "../../types"
import TactIcon from "./TactIcon.vue"

const SIZE_MAP: Record<TabStripSize, { container: string; tab: string; insetVar: string }> = {
  sm: {
    container: "h-(--ui-control-h-sm)",
    tab: "px-(--ui-control-px-sm) text-xs",
    insetVar: "--ui-control-inset-sm"
  },
  md: {
    container: "h-(--ui-control-h-md)",
    tab: "px-(--ui-control-px-md) text-sm",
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
const { pixelRatio } = useDevicePixelRatio()
const part = useUiParts("TabStrip", props)

const resolvedVariant = computed<TabStripVariant>(
  () => props.variant ?? components.value.TabStrip?.variant ?? "pill"
)
const resolvedSize = computed<TabStripSize>(
  () => props.size ?? components.value.TabStrip?.size ?? "sm"
)

const containerRef = ref<HTMLElement | null>(null)
const indicatorRef = ref<HTMLElement | null>(null)
const hasLens = computed(() => ["segmented", "pill", "outlined"].includes(resolvedVariant.value))
const { glassStyle: indicatorGlassStyle, isLiquidGlass } = useLiquidGlass(indicatorRef, {
  mode: "indicator",
  magnify: true,
  active: hasLens
})
const resolvedRounded = computed<TabStripRounded | undefined>(
  () =>
    props.rounded ??
    components.value.TabStrip?.rounded ??
    (isLiquidGlass.value && hasLens.value ? "full" : undefined)
)
const tabRefs = ref<HTMLElement[]>([])
// `null` until the tabs can be measured, so never in server-rendered HTML. Without the pill the
// selected tab has the same background itself, otherwise its light text would be unreadable.
const pillStyle = ref<{ left: string; width: string } | null>(null)

const roundedConfig = computed(() =>
  resolvedRounded.value
    ? ROUNDED_MAP[resolvedRounded.value]
    : { container: "rounded-(--ui-radius-control)", outerVar: "var(--ui-radius-control)" }
)
const sizeConfig = computed(() => SIZE_MAP[resolvedSize.value])
const isUnderline = computed(() => resolvedVariant.value === "underline")
// Snap the shared inset once so opposite edges don't round in different directions.
const tabInset = computed(() => {
  const token = `var(${sizeConfig.value.insetVar})`
  if (
    !containerRef.value ||
    (resolvedVariant.value !== "segmented" && resolvedVariant.value !== "outlined") ||
    !CSS.supports("padding", "round(nearest, 2px, 1px)")
  )
    return token
  return `round(nearest, ${token}, ${1 / pixelRatio.value}px)`
})

const innerRadius = computed(() =>
  isUnderline.value
    ? "9999px"
    : resolvedRounded.value === "full"
      ? "9999px"
      : resolvedRounded.value
        ? roundedConfig.value.outerVar
        : "max(0px, calc(var(--ui-radius-control) - var(--tab-inset)))"
)
const outerRadius = computed(() =>
  isUnderline.value
    ? "0px"
    : resolvedRounded.value === "full"
      ? "9999px"
      : resolvedRounded.value
        ? `min(calc(${roundedConfig.value.outerVar} * 9999), calc(${roundedConfig.value.outerVar} + var(--tab-inset)))`
        : "var(--ui-radius-control)"
)

const containerVariantClasses = computed(() => {
  switch (resolvedVariant.value) {
    case "segmented":
      return "border-border-200 bg-surface-200 border"
    case "outlined":
      return "border-(--ui-field-border) bg-(--ui-field-bg) border"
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
      return "inset-y-(--tab-inset) border-border-200 bg-surface border"
    case "outlined":
      return "inset-y-(--tab-inset) bg-surface-hover"
    case "underline":
      return "bottom-0 h-0.5 bg-primary"
    case "subtle":
      return "inset-y-(--tab-inset) bg-surface-hover"
    case "pill":
    default:
      return "inset-y-(--tab-inset) bg-primary"
  }
})

const activeTabClasses = computed(() => {
  switch (resolvedVariant.value) {
    case "segmented":
    case "outlined":
    case "underline":
    case "subtle":
      return "font-medium text-fg"
    case "pill":
    default:
      return "font-medium text-(--ui-primary-on)"
  }
})

const selectedIndex = computed(() =>
  props.options.findIndex((option) => option.value === props.modelValue)
)
// Without a selected tab the first one takes the focus, but not the highlight
const focusIndex = computed(() => Math.max(0, selectedIndex.value))

const selectedTab = computed(() => tabRefs.value[selectedIndex.value] ?? null)

const setTabRef = (el: unknown, idx: number) => {
  if (el instanceof HTMLElement) {
    tabRefs.value[idx] = el
  }
}

// Let the lifted lens and its shadow extend beyond a strip that needs no scrollport.
const fits = ref(false)
const updatePill = () => {
  const el = selectedTab.value
  const container = containerRef.value
  if (!el || !container) {
    pillStyle.value = null
    return
  }
  if (isLiquidGlass.value && hasLens.value) {
    const wasVisible = fits.value
    fits.value = tabsFit(container)
    // Wait until Vue restores overflow-x: auto before attempting to scroll.
    if (wasVisible && !fits.value) void nextTick(() => revealSelectedTab("instant"))
  }
  const elRect = el.getBoundingClientRect()
  if (elRect.width > 0) {
    // Absolute offsets start at the padding edge and scroll with the tabs. Divide by any ancestor
    // CSS transform scale (e.g. dialog zoom-in animation) while keeping fractional pixels at zoom.
    const containerRect = container.getBoundingClientRect()
    const scale = container.offsetWidth > 0 ? containerRect.width / container.offsetWidth : 1
    const borderLeft = parseFloat(getComputedStyle(container).borderLeftWidth) || 0
    pillStyle.value = {
      left: `${(elRect.left - containerRect.left) / scale - borderLeft + container.scrollLeft}px`,
      width: `${elRect.width / scale}px`
    }
    return
  }
  // Fallback for jsdom/happy-dom where getBoundingClientRect returns zeros
  pillStyle.value = el.offsetWidth
    ? { left: `${el.offsetLeft}px`, width: `${el.offsetWidth}px` }
    : null
}

// `scrollWidth` is of no use here: the highlight can stick out while it moves to its new place
const tabsFit = (container: HTMLElement) => {
  const edges = tabRefs.value.flatMap((tab) => {
    const { left, right } = tab.getBoundingClientRect()
    return [left, right]
  })
  const { paddingLeft, paddingRight } = getComputedStyle(container)
  const room = container.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)
  return Math.max(...edges) - Math.min(...edges) <= room + 1
}

// Tabs that do not fit scroll inside the strip. `scrollIntoView` would move the page as well.
const revealSelectedTab = (behavior: "auto" | "instant" = "auto") => {
  const container = containerRef.value
  const tab = selectedTab.value?.getBoundingClientRect()
  if (!container || !tab || tabsFit(container)) return
  const strip = container.getBoundingClientRect()
  const distance = (tab.left + tab.right - strip.left - strip.right) / 2
  container.scrollTo({ left: container.scrollLeft + distance, behavior })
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

const schedulePillUpdate = () => {
  void nextTick(() => {
    updatePill()
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(updatePill)
    }
  })
}

watch(
  () => [
    selectedIndex.value,
    props.options.map((option) => `${option.value}:${option.label ?? ""}`).join("|"),
    isLiquidGlass.value,
    props.fullWidth,
    resolvedSize.value,
    resolvedVariant.value
  ],
  () => {
    tabRefs.value.length = props.options.length
    schedulePillUpdate()
  },
  { flush: "post" }
)

watch(selectedIndex, () => revealSelectedTab(), { flush: "post" })

onMounted(() => {
  schedulePillUpdate()
})

// Measuring a tab can resize the observed glass indicator. Write only after
// the current ResizeObserver delivery has finished.
let measureFrame = 0
const onResize = () => {
  if (measureFrame) return
  measureFrame = requestAnimationFrame(() => {
    measureFrame = 0
    updatePill()
    revealSelectedTab("instant")
  })
}
useResizeObserver(containerRef, onResize)
useResizeObserver(selectedTab, onResize)
onBeforeUnmount(() => {
  if (measureFrame) cancelAnimationFrame(measureFrame)
})
</script>

<template>
  <div
    ref="containerRef"
    role="tablist"
    :data-ui-tabs="resolvedVariant"
    :data-ui-tabs-fit="(isLiquidGlass && hasLens && fits) || undefined"
    :class="
      part(
        'root',
        'relative isolate max-w-full min-w-0 items-center gap-1 overflow-x-auto overflow-y-hidden overscroll-x-contain p-(--tab-inset) [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden',
        sizeConfig.container,
        containerVariantClasses,
        !isUnderline && roundedConfig.container,
        props.fullWidth ? 'flex w-full' : 'inline-flex w-fit'
      )
    "
    :style="{ borderRadius: outerRadius, '--tab-inset': tabInset }"
  >
    <span
      v-if="pillStyle"
      ref="indicatorRef"
      aria-hidden="true"
      :class="
        part(
          'indicator',
          'absolute z-0 transition-[left,width] duration-fast ease-out',
          indicatorVariantClasses,
          isLiquidGlass && hasLens && 'ui-glass-indicator pointer-events-none'
        )
      "
      :style="{ ...pillStyle, borderRadius: innerRadius }"
    />
    <!-- Keep the fill behind the labels while the optical layer passes over them. -->
    <span
      v-if="pillStyle && isLiquidGlass && hasLens && resolvedVariant !== 'pill'"
      aria-hidden="true"
      class="ui-tab-optics pointer-events-none absolute inset-y-(--tab-inset)"
      :style="[{ ...pillStyle, borderRadius: innerRadius }, indicatorGlassStyle]"
    />

    <button
      v-for="(option, idx) in props.options"
      :ref="(el) => setTabRef(el, idx)"
      :key="option.value"
      type="button"
      role="tab"
      :title="option.title"
      :id="option.id"
      :data-testid="option.testId"
      :aria-controls="option.panelId"
      :aria-label="option.ariaLabel ?? (!option.label ? option.title : undefined)"
      :aria-selected="props.modelValue === option.value"
      :tabindex="idx === focusIndex ? 0 : -1"
      :class="
        part(
          'tab',
          // Only a label longer than the whole strip is cut, everything else scrolls
          'relative z-10 flex h-full max-w-full shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors duration-fast focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none',
          option.label ? sizeConfig.tab : 'px-1.5 text-xs',
          // Without an inset the strip would cut the outline off
          isUnderline && 'focus-visible:-outline-offset-2',
          // The tabs share the free width, so this is only the least distance between the labels
          props.fullWidth && 'flex-auto justify-center px-1',
          props.modelValue === option.value
            ? [
                activeTabClasses,
                !pillStyle &&
                  (resolvedVariant === 'segmented'
                    ? 'ring-border-200 bg-surface ring-1 ring-inset'
                    : resolvedVariant === 'outlined'
                      ? 'bg-surface-hover'
                      : resolvedVariant === 'subtle'
                        ? 'bg-primary-100'
                        : resolvedVariant === 'pill'
                          ? 'bg-primary'
                          : '')
              ]
            : 'text-fg-700 hover:text-fg hover:bg-surface-hover font-medium'
        )
      "
      :style="{ borderRadius: innerRadius }"
      @click="() => handleSelect(option.value)"
      @keydown="(event) => handleKeydown(event, idx)"
    >
      <slot
        name="icon"
        :option="option"
        :active="props.modelValue === option.value"
      >
        <tact-icon
          v-if="option.icon"
          :icon="option.icon"
          :size="14"
        />
      </slot>
      <span
        v-if="option.label"
        class="truncate"
      >
        {{ option.label }}
      </span>
      <span
        v-if="option.badge !== undefined && option.badge !== ''"
        class="font-mono text-[10px] leading-none tabular-nums opacity-80"
      >
        {{ option.badge }}
      </span>
      <span
        v-if="option.dot"
        class="bg-warning size-1.5 shrink-0 rounded-xs"
      />
    </button>
  </div>
</template>
