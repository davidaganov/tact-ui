<script setup lang="ts">
import { computed, type HTMLAttributes, ref } from "vue"
import { Star } from "@lucide/vue"
import { useFormControl } from "../../composables/useFormControl"
import { cn } from "../../lib/cn"
import TactIcon from "./TactIcon.vue"

defineOptions({ inheritAttrs: false })

const SIZE_MAP = {
  sm: { button: "size-6", icon: 14 },
  md: { button: "size-7", icon: 18 },
  lg: { button: "size-8", icon: 22 }
} as const
// An icon takes its fill from the variable, `fill-warning` would only reach the element around it
const FILLED = "text-warning [--ui-icon-fill:currentColor]"

const props = withDefaults(
  defineProps<{
    label: string
    max?: number
    readonly?: boolean
    disabled?: boolean
    clearable?: boolean
    size?: keyof typeof SIZE_MAP
    class?: HTMLAttributes["class"]
  }>(),
  {
    max: 5,
    readonly: false,
    disabled: false,
    clearable: true,
    size: "md",
    class: undefined
  }
)

const model = defineModel<number>({ default: 0 })
const { controlId, fieldAttrs } = useFormControl(model, {
  isRoot: true,
  isEmpty: () => !model.value
})

const hoverValue = ref<number | null>(null)
const buttonRefs = ref<HTMLButtonElement[]>([])

const stars = computed(() => Array.from({ length: Math.max(1, props.max) }, (_, i) => i + 1))
const displayValue = computed(() => hoverValue.value ?? model.value)
const activeTabStar = computed(() =>
  model.value >= 1 && model.value <= props.max ? model.value : 1
)

const setButtonRef = (el: unknown, index: number) => {
  if (el instanceof HTMLButtonElement) buttonRefs.value[index] = el
}

const focusStar = (star: number) => {
  const index = Math.max(0, Math.min(stars.value.length - 1, star - 1))
  buttonRefs.value[index]?.focus()
}

// A finger has no hover, it would leave the stars as they were touched
const handlePointerEnter = (event: PointerEvent, star: number) => {
  if (event.pointerType === "mouse") hoverValue.value = star
}

const selectStar = (star: number) => {
  if (props.disabled || props.readonly) return
  hoverValue.value = null
  if (props.clearable && model.value === star) {
    model.value = 0
    return
  }
  model.value = star
}

const handleKeydown = (event: KeyboardEvent, star: number) => {
  if (props.disabled || props.readonly) return
  if (event.key === "ArrowRight" || event.key === "ArrowUp") {
    event.preventDefault()
    const next = Math.min(props.max, (model.value || star) + 1)
    model.value = next
    focusStar(next)
  } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
    event.preventDefault()
    const prev = model.value - 1
    if (prev <= 0 && props.clearable) {
      model.value = 0
      focusStar(1)
    } else {
      const clamped = Math.max(1, prev)
      model.value = clamped
      focusStar(clamped)
    }
  } else if (event.key === "Home") {
    event.preventDefault()
    model.value = props.clearable ? 0 : 1
    focusStar(1)
  } else if (event.key === "End") {
    event.preventDefault()
    model.value = props.max
    focusStar(props.max)
  } else if (
    (event.key === "Backspace" || event.key === "Delete" || event.key === "0") &&
    props.clearable
  ) {
    event.preventDefault()
    model.value = 0
  }
}
</script>

<template>
  <div
    v-if="props.readonly"
    v-bind="$attrs"
    role="img"
    :aria-label="`${props.label}: ${model} / ${props.max}`"
    :class="cn('inline-flex items-center gap-0.5', props.class)"
  >
    <span
      v-for="star in stars"
      :key="star"
      class="inline-flex items-center justify-center"
      :class="SIZE_MAP[props.size].button"
    >
      <tact-icon
        :icon="Star"
        :size="SIZE_MAP[props.size].icon"
        :class="star <= model ? FILLED : 'text-fg-300'"
      />
    </span>
  </div>

  <div
    v-else
    v-bind="{ ...$attrs, ...fieldAttrs }"
    :id="controlId"
    role="radiogroup"
    :aria-label="props.label"
    :class="cn('inline-flex items-center gap-0.5', props.class)"
    @pointerleave="hoverValue = null"
  >
    <button
      v-for="(star, index) in stars"
      :key="star"
      :ref="(el) => setButtonRef(el, index)"
      type="button"
      role="radio"
      :tabindex="star === activeTabStar ? 0 : -1"
      :disabled="props.disabled"
      :aria-checked="model === star"
      :aria-label="`${star} / ${props.max}`"
      :class="
        cn(
          'focus-visible:ring-primary inline-flex cursor-pointer items-center justify-center rounded-sm transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none motion-reduce:hover:scale-100',
          SIZE_MAP[props.size].button
        )
      "
      @pointerenter="(event) => handlePointerEnter(event, star)"
      @click="() => selectStar(star)"
      @keydown="(event) => handleKeydown(event, star)"
    >
      <tact-icon
        :icon="Star"
        :size="SIZE_MAP[props.size].icon"
        :class="star <= displayValue ? FILLED : 'text-fg-300'"
      />
    </button>
  </div>
</template>
