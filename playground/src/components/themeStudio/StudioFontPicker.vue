<script setup lang="ts">
import { computed, ref } from "vue"
import { Check, ChevronDown } from "@lucide/vue"
import {
  fontPresets,
  TactIcon,
  TactPopover,
  TactScrollBlock,
  TactSearchField
} from "../../../../src"

const props = defineProps<{
  modelValue: string
  label: string
}>()

const emit = defineEmits<{
  "update:modelValue": [value: string]
}>()

const open = ref(false)
const query = ref("")

const entries = Object.entries(fontPresets).map(([key, [heading, body]]) => ({
  key,
  label: key
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" "),
  heading,
  body,
  family: `${heading}, ${body}, sans-serif`
}))

const active = computed(
  () => entries.find((entry) => entry.key === props.modelValue) ?? entries[0]!
)

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return entries.filter(
    (entry) =>
      !q ||
      entry.label.toLowerCase().includes(q) ||
      entry.heading.toLowerCase().includes(q) ||
      entry.body.toLowerCase().includes(q)
  )
})

const handleSelect = (key: string) => {
  open.value = false
  query.value = ""
  emit("update:modelValue", key)
}
</script>

<template>
  <tact-popover
    v-model:open="open"
    align="start"
    width="w-64"
    content-class="p-2"
  >
    <template #trigger>
      <button
        id="studio-control-font"
        type="button"
        :aria-label="props.label"
        class="border-border-200 bg-surface text-fg hover:border-border-300 focus-visible:ring-primary inline-flex h-(--ui-control-h-sm) w-full cursor-pointer items-center justify-between gap-2 rounded-(--ui-input-radius) border px-2.5 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none"
      >
        <span
          class="truncate font-medium"
          :style="{ fontFamily: active.family }"
        >
          {{ active.label }}
        </span>
        <tact-icon
          :icon="ChevronDown"
          :size="14"
          class="text-fg-500 shrink-0"
        />
      </button>
    </template>

    <div class="space-y-2">
      <tact-search-field
        v-model="query"
        size="sm"
        placeholder="Search fonts..."
      />

      <tact-scroll-block
        class="max-h-64"
        type="hover"
      >
        <div class="space-y-0.5 pr-3">
          <button
            v-for="entry in filtered"
            :key="entry.key"
            type="button"
            class="hover:bg-surface-100 focus-visible:ring-primary flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-start transition-colors focus-visible:ring-2 focus-visible:outline-none"
            :class="entry.key === props.modelValue ? 'bg-surface-100 text-fg' : 'text-fg-700'"
            @click="() => handleSelect(entry.key)"
          >
            <span class="min-w-0">
              <span
                class="block truncate text-sm font-medium"
                :style="{ fontFamily: entry.family }"
              >
                {{ entry.label }}
              </span>
              <span class="text-fg-500 block truncate text-[11px]">
                {{ entry.heading }} / {{ entry.body }}
              </span>
            </span>
            <tact-icon
              v-if="entry.key === props.modelValue"
              :icon="Check"
              :size="14"
              class="text-primary shrink-0"
            />
          </button>
        </div>
      </tact-scroll-block>
    </div>
  </tact-popover>
</template>
