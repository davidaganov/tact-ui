<script setup lang="ts" generic="TItem extends Record<string, unknown>">
import { AnimatePresence, Motion, MotionConfig } from "motion-v"
import { computed, onMounted, ref } from "vue"
import {
  type MotionDurationToken,
  type MotionPresetName,
  motionPresets,
  readMotionDuration
} from "./presets"

const props = withDefaults(
  defineProps<{
    items: readonly TItem[]
    keyField?: string
    preset?: MotionPresetName
    duration?: MotionDurationToken | number
    stagger?: number
    layout?: boolean
    tag?: "ul" | "ol" | "div"
  }>(),
  {
    keyField: "id",
    preset: "fadeUp",
    duration: undefined,
    stagger: 0.05,
    layout: true,
    tag: "ul"
  }
)

const containerRef = ref<HTMLElement | null>(null)
const durationInput = computed(() => props.duration ?? "normal")
const resolvedDuration = ref(readMotionDuration(durationInput.value))

const activePreset = computed(() => motionPresets[props.preset])
const itemTag = computed(() => (props.tag === "div" ? "div" : "li"))

const keyOf = (item: TItem, index: number) => {
  const value = item[props.keyField]
  return typeof value === "string" || typeof value === "number" ? value : index
}

const transitionFor = (index: number) => ({
  duration: typeof props.duration === "number" ? props.duration : resolvedDuration.value,
  // Without motion the items do not come one after another either
  delay: resolvedDuration.value ? Math.min(index * props.stagger, 0.4) : 0,
  ease: [0.22, 1, 0.36, 1] as [number, number, number, number]
})

onMounted(() => {
  resolvedDuration.value = readMotionDuration(durationInput.value, containerRef.value)
})
</script>

<template>
  <div
    ref="containerRef"
    class="w-full min-w-0 overflow-hidden"
  >
    <motion-config reduced-motion="user">
      <component
        :is="props.tag"
        class="flex w-full min-w-0 flex-col gap-2"
      >
        <animate-presence>
          <motion
            v-for="(item, index) in props.items"
            :key="keyOf(item, index)"
            :as="itemTag"
            class="min-w-0"
            :layout="props.layout"
            :initial="activePreset.initial"
            :animate="activePreset.animate"
            :exit="activePreset.exit"
            :transition="transitionFor(index)"
          >
            <slot
              :item="item"
              :index="index"
            />
          </motion>
        </animate-presence>
      </component>
    </motion-config>
  </div>
</template>
