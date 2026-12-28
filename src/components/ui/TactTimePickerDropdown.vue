<script setup lang="ts">
import type { Time } from "@internationalized/date"
import { computed, ref, watch } from "vue"
import { PopoverContent, PopoverPortal } from "reka-ui"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import { screenReaderTexts } from "../../lib/screenReaderTexts"
import {
  findAvailableHour,
  findAvailableMinute,
  isTimeOptionDisabled,
  padTimeUnit
} from "../../lib/timePicker"
import TactScrollBlock from "./TactScrollBlock.vue"

type ScrollBlockInstance = {
  contentElement: () => HTMLElement | null
}

const HOURS_IN_DAY = 24
const HOURS = Array.from({ length: HOURS_IN_DAY }, (_, i) => i)

const props = defineProps<{
  open: boolean
  hoursSelected: number | null
  minuteSelected: number | null
  minuteOptions: number[]
  minTime?: Time
  maxTime?: Time
}>()

const emit = defineEmits<{
  (e: "select-hour", hour: number): void
  (e: "select-minute", minute: number): void
}>()

const { locale, messages } = useUiKitConfig()
const texts = computed(() => screenReaderTexts(locale.value.code, messages.value))

const hourScrollRef = ref<ScrollBlockInstance | null>(null)
const minuteScrollRef = ref<ScrollBlockInstance | null>(null)

const isOptionDisabled = (hour: number, minute: number) =>
  isTimeOptionDisabled(hour, minute, props.minTime, props.maxTime)

const isHourDisabled = (hour: number) =>
  findAvailableMinute(
    hour,
    props.minuteOptions,
    props.minuteSelected,
    props.minTime,
    props.maxTime
  ) === undefined

const isMinuteDisabled = (minute: number) =>
  props.hoursSelected === null
    ? findAvailableHour(minute, props.minTime, props.maxTime) === undefined
    : isOptionDisabled(props.hoursSelected, minute)

const scrollToSelected = (scrollBlock: ScrollBlockInstance | null) => {
  const list = scrollBlock?.contentElement()
  const selected = list?.querySelector<HTMLElement>('[data-selected="true"]')
  if (!list || !selected) return
  // `scrollIntoView()` would scroll the page too, because the popup is not in its place yet
  list.scrollTop = selected.offsetTop - (list.clientHeight - selected.offsetHeight) / 2
}

const handleSelectHour = (hour: number) => {
  emit("select-hour", hour)
}

const handleSelectMinute = (minute: number) => {
  emit("select-minute", minute)
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) initFocusModality()
  }
)

// The lists appear later than `open` changes
watch([hourScrollRef, minuteScrollRef], (lists) => lists.forEach(scrollToSelected), {
  flush: "post"
})
</script>

<template>
  <popover-portal>
    <popover-content
      data-ui-panel="dropdown"
      position-strategy="fixed"
      side="bottom"
      align="end"
      class="border-border-200 bg-surface shadow-2 z-(--ui-z-popover) w-44 overflow-hidden rounded-(--ui-dropdown-radius) border p-2"
      :side-offset="6"
      :collision-padding="16"
      :avoid-collisions="true"
      @close-auto-focus="preventPointerCloseAutoFocus"
    >
      <div class="grid grid-cols-2 gap-1.5">
        <tact-scroll-block
          ref="hourScrollRef"
          height="208px"
          :offset-x="8"
        >
          <div
            role="group"
            class="space-y-0.5"
            :aria-label="texts.dateFieldHour ?? 'hour'"
          >
            <button
              v-for="hour in HOURS"
              :key="hour"
              type="button"
              class="flex h-(--ui-control-h-xs) w-full cursor-pointer items-center justify-center rounded-xs text-xs font-medium tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-35"
              :data-selected="props.hoursSelected === hour"
              :aria-pressed="props.hoursSelected === hour"
              :disabled="isHourDisabled(hour)"
              :class="
                props.hoursSelected === hour
                  ? 'bg-primary text-(--ui-primary-on)'
                  : 'text-fg hover:bg-surface-100'
              "
              @click="handleSelectHour(hour)"
            >
              {{ padTimeUnit(hour) }}
            </button>
          </div>
        </tact-scroll-block>

        <div class="border-border-100 border-s ps-1.5">
          <tact-scroll-block
            ref="minuteScrollRef"
            height="208px"
            :offset-x="8"
          >
            <div
              role="group"
              class="space-y-0.5"
              :aria-label="texts.dateFieldMinute ?? 'minute'"
            >
              <button
                v-for="minute in props.minuteOptions"
                :key="minute"
                type="button"
                class="flex h-(--ui-control-h-xs) w-full cursor-pointer items-center justify-center rounded-xs text-xs font-medium tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-35"
                :data-selected="props.minuteSelected === minute"
                :aria-pressed="props.minuteSelected === minute"
                :disabled="isMinuteDisabled(minute)"
                :class="
                  props.minuteSelected === minute
                    ? 'bg-primary text-(--ui-primary-on)'
                    : 'text-fg hover:bg-surface-100'
                "
                @click="handleSelectMinute(minute)"
              >
                {{ padTimeUnit(minute) }}
              </button>
            </div>
          </tact-scroll-block>
        </div>
      </div>
    </popover-content>
  </popover-portal>
</template>
