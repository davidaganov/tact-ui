<script setup lang="ts">
import { Motion, MotionConfig } from "motion-v"
import { computed, onMounted, ref } from "vue"
import { type MotionDurationToken, readMotionDuration } from "./presets"

export type MotionTextRevealBy = "word" | "char"
export type MotionTextRevealPreset = "fadeUp" | "blur" | "fade"

const props = withDefaults(
  defineProps<{
    text: string
    by?: MotionTextRevealBy
    preset?: MotionTextRevealPreset
    stagger?: number
    duration?: MotionDurationToken | number
    delay?: number
    tag?: "h1" | "h2" | "h3" | "p" | "span"
    /** `false` plays it every time the text comes into view, and not once at the start */
    once?: boolean
    replayKey?: number | string
  }>(),
  {
    by: "word",
    preset: "fadeUp",
    stagger: undefined,
    duration: undefined,
    delay: 0,
    tag: "h2",
    once: true,
    replayKey: 0
  }
)

const hostRef = ref<HTMLElement | null>(null)
const durationInput = computed(() => props.duration ?? "normal")
const resolvedDuration = ref(readMotionDuration(durationInput.value))

const tokens = computed(() => {
  if (props.by === "char") {
    return Array.from(props.text).map((char, index) => ({
      key: `${props.replayKey}-c-${index}`,
      text: char === " " ? "\u00A0" : char,
      isSpace: char === " "
    }))
  }
  return props.text
    .split(/(\s+)/)
    .filter(Boolean)
    .map((part, index) => ({
      key: `${props.replayKey}-w-${index}`,
      text: part,
      isSpace: /^\s+$/.test(part)
    }))
})

const stepStagger = computed(() => {
  if (typeof props.stagger === "number") return props.stagger
  return props.by === "char" ? 0.022 : 0.055
})

const initialState = computed(() => {
  if (props.preset === "blur") {
    return { opacity: 0, y: 10, filter: "blur(6px)" }
  }
  if (props.preset === "fade") {
    return { opacity: 0 }
  }
  return { opacity: 0, y: 14 }
})

const animateState = computed(() => {
  if (props.preset === "blur") {
    return { opacity: 1, y: 0, filter: "blur(0px)" }
  }
  if (props.preset === "fade") {
    return { opacity: 1 }
  }
  return { opacity: 1, y: 0 }
})

const transitionFor = (index: number) => ({
  duration: typeof props.duration === "number" ? props.duration : resolvedDuration.value,
  // Without motion the words do not come one after another either
  delay: resolvedDuration.value ? props.delay + index * stepStagger.value : 0,
  ease: [0.22, 1, 0.36, 1] as [number, number, number, number]
})

onMounted(() => {
  resolvedDuration.value = readMotionDuration(durationInput.value, hostRef.value)
})
</script>

<template>
  <component
    :is="props.tag"
    ref="hostRef"
    class="text-fg m-0 inline-flex flex-wrap items-baseline font-semibold tracking-tight"
  >
    <!-- A paragraph cannot have an `aria-label` -->
    <span class="sr-only select-none">{{ props.text }}</span>
    <motion-config reduced-motion="user">
      <template
        v-for="(token, index) in tokens"
        :key="token.key"
      >
        <span
          v-if="token.isSpace"
          class="whitespace-pre"
          aria-hidden="true"
        >
          {{ token.text }}
        </span>
        <motion
          v-else
          as="span"
          class="inline-block will-change-transform"
          aria-hidden="true"
          :initial="initialState"
          :animate="props.once ? animateState : undefined"
          :while-in-view="props.once ? undefined : animateState"
          :in-view-options="{ once: false }"
          :transition="transitionFor(index)"
        >
          {{ token.text }}
        </motion>
      </template>
    </motion-config>
  </component>
</template>
