<script setup lang="ts">
import { type Component, computed } from "vue"
import { Upload } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { cn } from "../../../lib/cn"
import TactIcon from "../../ui/TactIcon.vue"
import TactScrollBlock from "../../ui/TactScrollBlock.vue"

const props = withDefaults(
  defineProps<{
    isDragging?: boolean
    canAddMore?: boolean
    hasItems?: boolean
    disabled?: boolean
    error?: string | null
    icon?: Component
    iconSize?: number
    scrollOffsetY?: number
    compactButtonWidthClass?: string
    rowClass?: string
    containerClass?: string
    hideErrorWhileDragging?: boolean
    addAriaLabel?: string
  }>(),
  {
    isDragging: false,
    canAddMore: true,
    hasItems: false,
    disabled: false,
    error: undefined,
    icon: undefined,
    iconSize: 28,
    scrollOffsetY: 10,
    compactButtonWidthClass: "w-35",
    rowClass: "gap-3 py-1",
    containerClass: "gap-1.5",
    hideErrorWhileDragging: false,
    addAriaLabel: undefined
  }
)

const emit = defineEmits<{
  add: []
  dragenter: [event: DragEvent]
  dragleave: [event: DragEvent]
  dragover: [event: DragEvent]
  drop: [event: DragEvent]
}>()

const { messages } = useUiKitConfig()

const resolvedIcon = computed(() => props.icon ?? Upload)
const isDragActive = computed(() => !props.disabled && props.isDragging)

const resolvedAddAriaLabel = computed(() => props.addAriaLabel ?? messages.value.media.add)

const dragContainerClasses = computed(() => {
  if (!isDragActive.value) return ""
  if (!props.canAddMore) return "bg-primary-50/40 ring-2 ring-inset ring-primary/60"

  return props.hasItems ? "bg-primary-50/30" : ""
})

const handleAdd = () => {
  emit("add")
}

const handleDragEnter = (event: DragEvent) => {
  emit("dragenter", event)
}

const handleDragLeave = (event: DragEvent) => {
  emit("dragleave", event)
}

const handleDragOver = (event: DragEvent) => {
  event.preventDefault()
  emit("dragover", event)
}

const handleDrop = (event: DragEvent) => {
  emit("drop", event)
}
</script>

<template>
  <div :class="cn('flex w-full min-w-0 max-w-full flex-col', props.containerClass)">
    <div
      class="relative w-full min-w-0 overflow-auto rounded-(--ui-card-radius) transition-colors duration-(--ui-dur-fast)"
      :class="dragContainerClasses"
      @dragenter="handleDragEnter"
      @dragleave="handleDragLeave"
      @dragover="handleDragOver"
      @drop="handleDrop"
    >
      <tact-scroll-block
        width="100%"
        orientation="horizontal"
        :offset-y="props.scrollOffsetY"
      >
        <div
          :class="
            cn(
              'flex items-center px-1',
              props.hasItems ? 'w-max min-w-full' : 'w-full',
              props.rowClass
            )
          "
        >
          <button
            v-if="props.canAddMore"
            type="button"
            class="bg-surface text-primary hover:border-primary hover:bg-primary-50/40 focus-visible:ring-primary flex h-30 shrink-0 cursor-pointer items-center justify-center rounded-(--ui-radius-md) border-2 border-dashed transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="props.disabled"
            :aria-label="resolvedAddAriaLabel"
            :class="[
              isDragActive
                ? 'border-primary bg-primary-50/60'
                : props.error
                  ? 'border-danger'
                  : 'border-border-200',
              props.hasItems ? props.compactButtonWidthClass : 'w-full'
            ]"
            @click="handleAdd"
          >
            <tact-icon
              :icon="resolvedIcon"
              :size="props.iconSize"
            />
          </button>

          <slot />
        </div>
      </tact-scroll-block>
    </div>

    <slot name="after" />

    <p
      v-if="props.error"
      class="text-danger-ink text-xs"
      :class="props.hideErrorWhileDragging && props.isDragging ? 'opacity-0' : ''"
    >
      {{ props.error }}
    </p>

    <slot name="footer" />
  </div>
</template>
