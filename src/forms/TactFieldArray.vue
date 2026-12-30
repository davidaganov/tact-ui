<script setup lang="ts" generic="TItem extends Record<string, unknown>">
import { computed } from "vue"
import { ArrowDown, ArrowUp, Plus, Trash2 } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import { formatMessage } from "../lib/formatMessage"
import translations from "./messages.json"

const props = withDefaults(
  defineProps<{
    label?: string
    addLabel?: string
    minItems?: number
    maxItems?: number
    reorderable?: boolean
    defaultItem?: () => TItem
  }>(),
  {
    label: undefined,
    addLabel: undefined,
    minItems: 0,
    maxItems: 20,
    reorderable: true,
    defaultItem: () => ({}) as TItem
  }
)

const { messages } = useAddonConfig("forms", translations)
const formsText = computed(() => messages.value.forms)
const resolvedAddLabel = computed(() => props.addLabel ?? formsText.value?.add ?? "Add")

const items = defineModel<TItem[]>({ default: () => [] })

const handleAdd = () => {
  if (items.value.length >= props.maxItems) return
  items.value = [...items.value, props.defaultItem()]
}

const handleRemove = (index: number) => {
  if (items.value.length <= props.minItems) return
  items.value = items.value.filter((_, idx) => idx !== index)
}

const handleUpdate = (index: number, patch: Partial<TItem>) => {
  items.value = items.value.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
}

const handleMove = (index: number, delta: -1 | 1) => {
  const target = index + delta
  if (target < 0 || target >= items.value.length) return
  const next = [...items.value]
  const [moved] = next.splice(index, 1)
  if (!moved) return
  next.splice(target, 0, moved)
  items.value = next
}
</script>

<template>
  <div class="w-full min-w-0 space-y-2.5">
    <div
      v-if="props.label"
      class="flex items-center justify-between gap-2"
    >
      <span class="text-fg text-xs font-semibold">{{ props.label }}</span>
      <span class="text-fg-500 text-xs tabular-nums">
        {{ items.length }}{{ props.maxItems < 20 ? ` / ${props.maxItems}` : "" }}
      </span>
    </div>

    <div class="space-y-2">
      <div
        v-for="(item, index) in items"
        :key="index"
        class="border-border-200 bg-surface flex flex-wrap items-center gap-2 rounded-(--ui-radius-md) border p-2.5"
      >
        <div class="min-w-0 flex-1">
          <slot
            name="item"
            :item="item"
            :index="index"
            :update="(patch: Partial<TItem>) => handleUpdate(index, patch)"
            :remove="() => handleRemove(index)"
          />
        </div>

        <div class="flex shrink-0 items-center gap-0.5">
          <template v-if="props.reorderable">
            <tact-button
              type="button"
              size="xs"
              color="neutral"
              variant="ghost"
              :icon="ArrowUp"
              :disabled="index === 0"
              :aria-label="
                formatMessage(formsText?.moveUp ?? 'Move item {index} up', { index: index + 1 })
              "
              :title="
                formatMessage(formsText?.moveUp ?? 'Move item {index} up', { index: index + 1 })
              "
              @click="() => handleMove(index, -1)"
            />
            <tact-button
              type="button"
              size="xs"
              color="neutral"
              variant="ghost"
              :icon="ArrowDown"
              :disabled="index === items.length - 1"
              :aria-label="
                formatMessage(formsText?.moveDown ?? 'Move item {index} down', { index: index + 1 })
              "
              :title="
                formatMessage(formsText?.moveDown ?? 'Move item {index} down', { index: index + 1 })
              "
              @click="() => handleMove(index, 1)"
            />
          </template>
          <tact-button
            type="button"
            size="xs"
            color="danger"
            variant="ghost"
            :icon="Trash2"
            :disabled="items.length <= props.minItems"
            :aria-label="
              formatMessage(formsText?.remove ?? 'Remove item {index}', { index: index + 1 })
            "
            :title="formatMessage(formsText?.remove ?? 'Remove item {index}', { index: index + 1 })"
            @click="() => handleRemove(index)"
          />
        </div>
      </div>
    </div>

    <tact-button
      type="button"
      size="sm"
      color="neutral"
      variant="outline"
      :prepend-icon="Plus"
      :disabled="items.length >= props.maxItems"
      @click="handleAdd"
    >
      {{ resolvedAddLabel }}
    </tact-button>
  </div>
</template>
