<script setup lang="ts">
import { computed } from "vue"
import type { DataTableMobileBreakpoint } from "../../types"
import TactSkeletonLine from "./TactSkeletonLine.vue"

const props = withDefaults(
  defineProps<{
    rows?: number
    cols?: number
    hasAvatar?: boolean
    mobileBreakpoint?: DataTableMobileBreakpoint
  }>(),
  {
    rows: 5,
    cols: 4,
    hasAvatar: false,
    mobileBreakpoint: "sm"
  }
)

const rowArray = computed(() => Array.from({ length: props.rows }))
const colArray = computed(() => Array.from({ length: props.cols }))

const desktopWrapperClass = computed(() => {
  if (props.mobileBreakpoint === "lg") return "hidden lg:block"
  if (props.mobileBreakpoint === "md") return "hidden md:block"
  return "hidden sm:block"
})

const mobileWrapperClass = computed(() => {
  if (props.mobileBreakpoint === "lg") return "block lg:hidden"
  if (props.mobileBreakpoint === "md") return "block md:hidden"
  return "block sm:hidden"
})
</script>

<template>
  <div class="w-full min-w-0">
    <div :class="desktopWrapperClass">
      <div
        v-for="(_, rowIdx) in rowArray"
        :key="rowIdx"
        class="border-border-200 flex items-center gap-4 border-b px-4 py-3 last:border-0"
      >
        <tact-skeleton-line
          v-if="props.hasAvatar"
          class="size-8 shrink-0 rounded-(--ui-avatar-radius)"
        />
        <tact-skeleton-line
          v-for="(__, colIdx) in colArray"
          :key="colIdx"
          class="h-4 flex-1"
          :class="colIdx === colArray.length - 1 ? 'max-w-15' : 'max-w-[70%]'"
        />
      </div>
    </div>

    <div :class="mobileWrapperClass">
      <div
        v-for="(_, rowIdx) in rowArray"
        :key="rowIdx"
        class="border-border-200 space-y-3 border-b p-4 last:border-0"
      >
        <div class="flex items-center gap-3">
          <tact-skeleton-line class="size-9 shrink-0 rounded-(--ui-avatar-radius)" />
          <div class="flex flex-1 flex-col gap-1.5">
            <tact-skeleton-line class="h-4 w-1/3" />
            <tact-skeleton-line class="h-3 w-1/2" />
          </div>
        </div>
        <tact-skeleton-line class="h-10 w-full rounded-xs" />
      </div>
    </div>
  </div>
</template>
