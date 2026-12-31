<script setup lang="ts">
import { computed, type HTMLAttributes, ref } from "vue"
import { useFormControl } from "../../composables/useFormControl"
import { useLiquidGlass } from "../../composables/useLiquidGlass"
import { cn } from "../../lib/cn"
import type { SliderAreaValue } from "../../types"

const props = withDefaults(
  defineProps<{
    label: string
    xLabel?: string
    yLabel?: string
    minX?: number
    maxX?: number
    stepX?: number
    minY?: number
    maxY?: number
    stepY?: number
    disabled?: boolean
    class?: HTMLAttributes["class"]
  }>(),
  {
    xLabel: "X",
    yLabel: "Y",
    minX: 0,
    maxX: 100,
    stepX: 1,
    minY: 0,
    maxY: 100,
    stepY: 1,
    disabled: false,
    class: undefined
  }
)

const model = defineModel<SliderAreaValue>({
  default: () => ({ x: 50, y: 50 })
})

const { fieldAttrs } = useFormControl(model)

const areaRef = ref<HTMLElement | null>(null)
const thumbRef = ref<HTMLElement | null>(null)
const lensRef = ref<HTMLElement | null>(null)
const dragging = ref(false)
const pointerFocus = ref(false)
const dragPos = ref<{ x: number; y: number } | null>(null)
const { glassStyle, isLiquidGlass } = useLiquidGlass(lensRef, {
  mode: "lens",
  magnify: true
})

const snap = (value: number, min: number, max: number, step: number) => {
  const safeStep = step > 0 ? step : 1
  const clamped = Math.min(max, Math.max(min, value))
  const stepped = min + Math.round((clamped - min) / safeStep) * safeStep
  return Math.min(max, Math.max(min, Number(stepped.toFixed(6))))
}

const current = computed<SliderAreaValue>(() => ({
  x: snap(model.value.x, props.minX, props.maxX, props.stepX),
  y: snap(model.value.y, props.minY, props.maxY, props.stepY)
}))

const percentX = computed(() => {
  const span = props.maxX - props.minX
  return span > 0 ? ((current.value.x - props.minX) / span) * 100 : 0
})

const percentY = computed(() => {
  const span = props.maxY - props.minY
  return span > 0 ? ((current.value.y - props.minY) / span) * 100 : 0
})

const thumbLeft = computed(() => dragPos.value?.x ?? percentX.value)
const thumbBottom = computed(() => dragPos.value?.y ?? percentY.value)

const valueText = computed(
  () => `${props.xLabel}: ${current.value.x}, ${props.yLabel}: ${current.value.y}`
)

const commit = (x: number, y: number) => {
  model.value = {
    x: snap(x, props.minX, props.maxX, props.stepX),
    y: snap(y, props.minY, props.maxY, props.stepY)
  }
}

const updateFromPointer = (clientX: number, clientY: number) => {
  const rect = areaRef.value?.getBoundingClientRect()
  if (!rect || rect.width <= 0 || rect.height <= 0) return
  const ratioX = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
  const ratioY = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height))
  if (dragging.value && isLiquidGlass.value) {
    dragPos.value = { x: ratioX * 100, y: ratioY * 100 }
  }
  commit(
    props.minX + ratioX * (props.maxX - props.minX),
    props.minY + ratioY * (props.maxY - props.minY)
  )
}

const handlePointerDown = (event: PointerEvent) => {
  if (props.disabled) return
  pointerFocus.value = true
  dragging.value = true
  areaRef.value?.setPointerCapture?.(event.pointerId)
  updateFromPointer(event.clientX, event.clientY)
  thumbRef.value?.focus()
}

const handlePointerMove = (event: PointerEvent) => {
  if (!dragging.value || props.disabled) return
  updateFromPointer(event.clientX, event.clientY)
}

const handlePointerUp = (event: PointerEvent) => {
  if (!dragging.value) return
  dragging.value = false
  dragPos.value = null
  if (areaRef.value?.hasPointerCapture?.(event.pointerId)) {
    areaRef.value.releasePointerCapture(event.pointerId)
  }
}

const handleKeydown = (event: KeyboardEvent) => {
  if (props.disabled) return
  pointerFocus.value = false
  const mult = event.shiftKey ? 10 : 1
  if (event.key === "ArrowRight") {
    event.preventDefault()
    commit(current.value.x + props.stepX * mult, current.value.y)
  } else if (event.key === "ArrowLeft") {
    event.preventDefault()
    commit(current.value.x - props.stepX * mult, current.value.y)
  } else if (event.key === "ArrowUp") {
    event.preventDefault()
    commit(current.value.x, current.value.y + props.stepY * mult)
  } else if (event.key === "ArrowDown") {
    event.preventDefault()
    commit(current.value.x, current.value.y - props.stepY * mult)
  } else if (event.key === "Home") {
    event.preventDefault()
    commit(props.minX, current.value.y)
  } else if (event.key === "End") {
    event.preventDefault()
    commit(props.maxX, current.value.y)
  } else if (event.key === "PageUp") {
    event.preventDefault()
    commit(current.value.x, props.maxY)
  } else if (event.key === "PageDown") {
    event.preventDefault()
    commit(current.value.x, props.minY)
  }
}
</script>

<template>
  <div
    ref="areaRef"
    data-ui-slider-area
    :data-dragging="(isLiquidGlass && dragging) || undefined"
    :data-pointer-focus="(isLiquidGlass && pointerFocus) || undefined"
    :data-following="dragPos ? '' : undefined"
    :class="
      cn(
        'border-border-200 bg-surface-100 relative h-40 w-full cursor-crosshair touch-none rounded-(--ui-card-radius) border select-none',
        isLiquidGlass && 'ui-glass-area',
        props.disabled && 'cursor-not-allowed opacity-50',
        props.class
      )
    "
    @pointerdown="handlePointerDown"
    @pointermove="handlePointerMove"
    @pointerup="handlePointerUp"
    @pointercancel="handlePointerUp"
    @lostpointercapture="handlePointerUp"
    @focusout="pointerFocus = false"
  >
    <div
      class="bg-border-200/70 pointer-events-none absolute inset-x-0 top-1/2 h-px"
      aria-hidden="true"
    />
    <div
      class="bg-border-200/70 pointer-events-none absolute inset-y-0 left-1/2 w-px"
      aria-hidden="true"
    />

    <div
      v-bind="fieldAttrs"
      ref="thumbRef"
      role="slider"
      :tabindex="props.disabled ? -1 : 0"
      :aria-label="props.label"
      :aria-valuemin="props.minX"
      :aria-valuemax="props.maxX"
      :aria-valuenow="current.x"
      :aria-valuetext="valueText"
      :aria-disabled="props.disabled || undefined"
      :class="
        cn(
          'absolute -translate-x-1/2 translate-y-1/2 cursor-grab active:cursor-grabbing focus-visible:outline-none',
          !dragPos &&
            'transition-[left,bottom] duration-fast ease-out motion-reduce:transition-none',
          isLiquidGlass
            ? 'ui-glass-handle rounded-full'
            : 'border-primary bg-surface focus-visible:ring-primary size-5 rounded-xs border-2 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface'
        )
      "
      :style="{ left: `${thumbLeft}%`, bottom: `${thumbBottom}%` }"
      @keydown="handleKeydown"
    >
      <span
        ref="lensRef"
        aria-hidden="true"
        :class="
          isLiquidGlass ? 'ui-glass-thumb pointer-events-none absolute rounded-full' : 'hidden'
        "
        :style="glassStyle"
      />
    </div>
  </div>
</template>
