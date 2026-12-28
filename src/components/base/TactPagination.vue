<script setup lang="ts">
import { computed } from "vue"
import { ChevronLeft, ChevronRight } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { formatMessage } from "../../lib/formatMessage"
import TactButton from "../ui/TactButton.vue"
import TactIcon from "../ui/TactIcon.vue"

const props = withDefaults(
  defineProps<{
    page: number
    pageSize: number
    total: number
    totalPages?: number
    rangeStart?: number
    rangeEnd?: number
    showPages?: boolean
    disabled?: boolean
  }>(),
  {
    totalPages: undefined,
    rangeStart: undefined,
    rangeEnd: undefined,
    showPages: true,
    disabled: false
  }
)

const emit = defineEmits<{
  (e: "update:page", page: number): void
}>()

const { messages } = useUiKitConfig()

const totalPages = computed(() =>
  Math.max(1, props.totalPages ?? Math.ceil(props.total / props.pageSize))
)

const rangeStart = computed(() => {
  if (props.total === 0) return 0
  if (props.rangeStart !== undefined) return props.rangeStart
  return (props.page - 1) * props.pageSize + 1
})

const rangeEnd = computed(() => {
  if (props.rangeEnd !== undefined) return Math.min(props.rangeEnd, props.total)
  return Math.min(props.page * props.pageSize, props.total)
})
const hasPrev = computed(() => props.page > 1)
const hasNext = computed(() => props.page < totalPages.value)

const pageItems = computed<Array<number | "ellipsis">>(() => {
  const count = totalPages.value
  if (count <= 1) return []
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1)

  const current = Math.min(Math.max(props.page, 1), count)
  const items: Array<number | "ellipsis"> = [1]
  const left = Math.max(2, current - 1)
  const right = Math.min(count - 1, current + 1)

  if (left > 2) items.push("ellipsis")
  for (let p = left; p <= right; p++) items.push(p)
  if (right < count - 1) items.push("ellipsis")
  items.push(count)

  return items
})

const summaryText = computed(() => {
  // The page may be past the end, for example after rows were deleted or filtered out
  if (rangeStart.value > props.total || props.total <= 0) return messages.value.common.noResults
  return formatMessage(messages.value.common.showing, {
    start: rangeStart.value,
    end: rangeEnd.value,
    total: props.total
  })
})

const handlePrev = () => {
  if (hasPrev.value) {
    emit("update:page", Math.min(props.page - 1, totalPages.value))
  }
}

const handleNext = () => {
  if (hasNext.value) {
    emit("update:page", props.page + 1)
  }
}

const handlePage = (target: number) => {
  if (target !== props.page && target >= 1 && target <= totalPages.value) {
    emit("update:page", target)
  }
}
</script>

<template>
  <div
    class="border-border-200 flex flex-wrap items-center justify-between gap-(--ui-gap) border-t p-(--ui-cell-padding)"
  >
    <span class="text-body-sm text-fg-500">
      {{ summaryText }}
    </span>

    <div class="flex flex-wrap items-center gap-1">
      <tact-button
        variant="soft"
        size="sm"
        :disabled="props.disabled || !hasPrev"
        @click="handlePrev"
      >
        <template #icon-left>
          <tact-icon
            class="rtl:rotate-180"
            :icon="ChevronLeft"
            :size="14"
          />
        </template>
        {{ messages.common.previous }}
      </tact-button>

      <template v-if="props.showPages && pageItems.length">
        <template
          v-for="(item, index) in pageItems"
          :key="item === 'ellipsis' ? `ellipsis-${index}` : item"
        >
          <span
            v-if="item === 'ellipsis'"
            class="text-fg-500 px-1 text-sm select-none"
            aria-hidden="true"
          >
            …
          </span>
          <tact-button
            v-else
            size="sm"
            :color="item === props.page ? 'primary' : 'neutral'"
            :variant="item === props.page ? 'solid' : 'ghost'"
            :disabled="props.disabled"
            :aria-current="item === props.page ? 'page' : undefined"
            class="min-w-(--ui-control-h-sm) px-2 tabular-nums"
            @click="() => handlePage(item)"
          >
            {{ item }}
          </tact-button>
        </template>
      </template>

      <tact-button
        variant="soft"
        size="sm"
        :disabled="props.disabled || !hasNext"
        @click="handleNext"
      >
        {{ messages.common.next }}
        <template #icon-right>
          <tact-icon
            class="rtl:rotate-180"
            :icon="ChevronRight"
            :size="14"
          />
        </template>
      </tact-button>
    </div>
  </div>
</template>
