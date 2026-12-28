<script setup lang="ts" generic="T = unknown">
import { computed, type HTMLAttributes, ref, useTemplateRef, watch } from "vue"
import { ChevronLeft, ChevronRight } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { cn } from "../../lib/cn"
import TactButton from "./TactButton.vue"
import TactIcon from "./TactIcon.vue"

const SWIPE_THRESHOLD = 40

const props = withDefaults(
  defineProps<{
    items: readonly T[]
    label: string
    loop?: boolean
    showArrows?: boolean
    showDots?: boolean
    class?: HTMLAttributes["class"]
  }>(),
  {
    loop: false,
    showArrows: true,
    showDots: true,
    class: undefined
  }
)

const activeIndex = defineModel<number>({ default: 0 })

const { messages } = useUiKitConfig()
const pointerStartX = ref<number | null>(null)
const track = useTemplateRef<HTMLElement>("track")

const isRtl = () => track.value !== null && getComputedStyle(track.value).direction === "rtl"

const count = computed(() => props.items.length)
const current = computed(() => {
  if (count.value === 0) return 0
  return Math.max(0, Math.min(count.value - 1, activeIndex.value))
})

const canPrev = computed(() => count.value > 1 && (props.loop || current.value > 0))
const canNext = computed(() => count.value > 1 && (props.loop || current.value < count.value - 1))

const goTo = (nextIndex: number) => {
  if (count.value === 0) return
  if (props.loop) {
    activeIndex.value = ((nextIndex % count.value) + count.value) % count.value
    return
  }
  activeIndex.value = Math.max(0, Math.min(count.value - 1, nextIndex))
}

const handlePrev = () => {
  if (canPrev.value) goTo(current.value - 1)
}

const handleNext = () => {
  if (canNext.value) goTo(current.value + 1)
}

const handleKeydown = (event: KeyboardEvent) => {
  // Inside of a slide the keys belong to what is there, like a text field
  if (count.value <= 1 || (event.target instanceof Node && track.value?.contains(event.target)))
    return
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault()
    if ((event.key === "ArrowRight") === isRtl()) handlePrev()
    else handleNext()
  } else if (event.key === "Home") {
    event.preventDefault()
    goTo(0)
  } else if (event.key === "End") {
    event.preventDefault()
    goTo(count.value - 1)
  }
}

const handlePointerDown = (event: PointerEvent) => {
  if (count.value <= 1) return
  // Selecting text in a field is no swipe
  if (event.target instanceof Element && event.target.closest("input, textarea, select")) return
  pointerStartX.value = event.clientX
}

const handlePointerUp = (event: PointerEvent) => {
  if (pointerStartX.value === null) return
  const delta = event.clientX - pointerStartX.value
  pointerStartX.value = null
  if (Math.abs(delta) < SWIPE_THRESHOLD) return
  if (delta < 0 === isRtl()) handlePrev()
  else handleNext()
}

const handlePointerCancel = () => {
  pointerStartX.value = null
}

watch(count, (nextCount) => {
  if (nextCount === 0) {
    activeIndex.value = 0
  } else if (activeIndex.value >= nextCount) {
    activeIndex.value = nextCount - 1
  }
})
</script>

<template>
  <section
    :aria-roledescription="messages.screenReader?.carouselRoleDescription ?? 'carousel'"
    tabindex="0"
    :aria-label="props.label"
    :class="
      cn(
        'border-border-200 bg-surface focus-visible:ring-primary relative flex flex-col gap-3 rounded-(--ui-card-radius) border p-3 focus-visible:ring-2 focus-visible:outline-none',
        props.class
      )
    "
    @keydown="handleKeydown"
  >
    <div
      ref="track"
      class="relative overflow-hidden rounded-[max(0px,calc(var(--ui-card-radius)-4px))] touch-pan-y select-none"
      @pointerdown="handlePointerDown"
      @pointerup="handlePointerUp"
      @pointercancel="handlePointerCancel"
    >
      <div
        class="flex -translate-x-(--slide) transition-transform duration-300 ease-out motion-reduce:transition-none rtl:translate-x-(--slide)"
        :style="{ '--slide': `${current * 100}%` }"
      >
        <div
          v-for="(item, index) in props.items"
          :key="index"
          role="group"
          :aria-roledescription="messages.screenReader?.carouselSlideRoleDescription ?? 'slide'"
          class="w-full shrink-0"
          :aria-label="`${index + 1} / ${count}`"
          :aria-hidden="index !== current"
          :inert="index !== current"
        >
          <slot
            name="slide"
            :item="item"
            :index="index"
            :active="index === current"
          />
        </div>
      </div>
    </div>

    <div
      v-if="count > 1 && (props.showArrows || props.showDots)"
      class="flex items-center justify-between gap-2"
    >
      <tact-button
        v-if="props.showArrows"
        type="button"
        variant="outline"
        color="neutral"
        size="sm"
        icon
        :disabled="!canPrev"
        :aria-label="messages.common.previous"
        @click="handlePrev"
      >
        <tact-icon
          class="rtl:rotate-180"
          :icon="ChevronLeft"
          :size="16"
        />
      </tact-button>

      <div
        v-if="props.showDots"
        class="mx-auto flex items-center gap-1.5"
      >
        <button
          v-for="(_, index) in props.items"
          :key="index"
          type="button"
          class="focus-visible:ring-primary flex size-(--ui-control-h-xs) cursor-pointer items-center justify-center rounded-(--ui-button-radius) focus-visible:ring-2 focus-visible:outline-none"
          :aria-label="`${index + 1} / ${count}`"
          :aria-current="index === current ? 'true' : undefined"
          @click="() => goTo(index)"
        >
          <span
            class="block h-2 rounded-xs transition-[width,background-color] motion-reduce:transition-none"
            :class="index === current ? 'bg-primary w-4' : 'bg-fg-300 w-2'"
          />
        </button>
      </div>

      <tact-button
        v-if="props.showArrows"
        type="button"
        variant="outline"
        color="neutral"
        size="sm"
        icon
        :disabled="!canNext"
        :aria-label="messages.common.next"
        @click="handleNext"
      >
        <tact-icon
          class="rtl:rotate-180"
          :icon="ChevronRight"
          :size="16"
        />
      </tact-button>
    </div>
  </section>
</template>
