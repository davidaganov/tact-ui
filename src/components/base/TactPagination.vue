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
    disabled?: boolean
  }>(),
  {
    disabled: false
  }
)

const emit = defineEmits<{
  (e: "update:page", page: number): void
}>()

const { messages } = useUiKitConfig()

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))

const rangeStart = computed(() => {
  if (props.total === 0) return 0
  return (props.page - 1) * props.pageSize + 1
})

const rangeEnd = computed(() => Math.min(props.page * props.pageSize, props.total))
const hasPrev = computed(() => props.page > 1)
const hasNext = computed(() => props.page < totalPages.value)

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
</script>

<template>
  <div
    class="border-border-200 flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3"
  >
    <span class="text-body-sm text-fg-500">
      {{ summaryText }}
    </span>

    <div class="flex items-center gap-1.5">
      <tact-button
        variant="soft"
        size="sm"
        :disabled="props.disabled || !hasPrev"
        @click="handlePrev"
      >
        <template #icon-left>
          <tact-icon
            :icon="ChevronLeft"
            :size="14"
          />
        </template>
        {{ messages.common.previous }}
      </tact-button>

      <tact-button
        variant="soft"
        size="sm"
        :disabled="props.disabled || !hasNext"
        @click="handleNext"
      >
        {{ messages.common.next }}
        <template #icon-right>
          <tact-icon
            :icon="ChevronRight"
            :size="14"
          />
        </template>
      </tact-button>
    </div>
  </div>
</template>
