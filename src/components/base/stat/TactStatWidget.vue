<script setup lang="ts">
import { type Component, computed } from "vue"
import TactSkeletonLine from "../../skeleton/TactSkeletonLine.vue"
import TactIcon from "../../ui/TactIcon.vue"

const props = withDefaults(
  defineProps<{
    icon: Component
    label: string
    count?: number | string
    loading?: boolean
    active?: boolean
    iconBg: string
    iconColor: string
    static?: boolean
    activeBg?: string
    activeBorder?: string
    colSpanFull?: boolean
  }>(),
  {
    count: 0,
    loading: false,
    active: false,
    static: false,
    activeBg: "var(--ui-surface)",
    activeBorder: "var(--ui-border-200)",
    colSpanFull: false
  }
)

const emit = defineEmits<{
  (e: "click"): void
}>()

const activeStyle = computed(() => {
  if (!props.active) return {}
  return {
    backgroundColor: props.activeBg,
    borderColor: props.activeBorder
  }
})

const rootClass = computed(() => [
  props.colSpanFull ? "col-span-2 sm:col-span-1" : "",
  !props.static
    ? "group hover:border-border-300 hover:shadow-2 focus-visible:ring-primary cursor-pointer transition-all duration-150 motion-safe:hover:translate-y-(--ui-hover-lift) focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
    : "cursor-text select-text"
])

const handleClick = () => {
  if (props.static) return
  emit("click")
}
</script>

<template>
  <component
    :is="props.static ? 'div' : 'button'"
    class="border-border-200 bg-surface/95 shadow-1 flex min-w-36 shrink-0 items-center gap-3 rounded-(--ui-card-radius) border p-(--ui-cell-padding) text-start sm:min-w-0 sm:shrink"
    :type="props.static ? undefined : 'button'"
    :class="rootClass"
    :style="activeStyle"
    @click="handleClick"
  >
    <div
      class="flex size-9 shrink-0 items-center justify-center rounded-md"
      :class="props.iconBg"
    >
      <tact-icon
        :icon="props.icon"
        :size="22"
        :class="props.iconColor"
      />
    </div>

    <div class="min-w-0 flex-1">
      <div class="text-label-sm text-fg-500 line-clamp-2 leading-tight font-medium">
        {{ props.label }}
      </div>
      <tact-skeleton-line
        v-if="props.loading"
        class="mt-0.5 h-6 w-10"
      />
      <div
        v-else
        class="text-h5 text-fg mt-0.5 leading-6 font-bold tabular-nums"
      >
        {{ props.count ?? "—" }}
      </div>
    </div>
  </component>
</template>
