<script setup lang="ts" generic="TItem extends Record<string, unknown>">
import { MotionConfig, ReorderGroup, ReorderItem } from "motion-v"
import { GripVertical } from "@lucide/vue"
import TactStatusBadge from "../components/ui/TactStatusBadge.vue"

const props = withDefaults(
  defineProps<{
    keyField?: string
    labelField?: string
    metaField?: string
    axis?: "y" | "x"
  }>(),
  {
    keyField: "id",
    labelField: "label",
    metaField: "meta",
    axis: "y"
  }
)

const items = defineModel<TItem[]>({ default: () => [] })

const keyOf = (item: TItem, index: number) => {
  const value = item[props.keyField]
  return typeof value === "string" || typeof value === "number" ? value : index
}

const handleReorder = (next: unknown[]) => {
  items.value = next as TItem[]
}
</script>

<template>
  <motion-config reduced-motion="user">
    <reorder-group
      as="ul"
      :axis="props.axis"
      :values="items"
      class="flex w-full min-w-0 gap-2"
      :class="props.axis === 'x' ? 'flex-row flex-wrap' : 'flex-col'"
      @update:values="handleReorder"
    >
      <reorder-item
        v-for="(item, index) in items"
        :key="keyOf(item, index)"
        v-slot="{ isDragging }"
        as="li"
        :value="item"
        class="list-none"
      >
        <div
          class="border-border-200 bg-surface flex cursor-grab items-center justify-between gap-3 rounded-(--ui-radius-md) border px-3 py-2.5 select-none active:cursor-grabbing"
          :class="
            isDragging
              ? 'border-primary/60 shadow-3 ring-primary/20 ring-2'
              : 'hover:border-primary/40 shadow-1'
          "
        >
          <div class="flex min-w-0 items-center gap-2">
            <grip-vertical
              class="text-fg-400 size-3.5 shrink-0"
              aria-hidden="true"
            />
            <slot
              :item="item"
              :index="index"
              :is-dragging="isDragging"
            >
              <span class="text-fg truncate text-sm font-medium">
                {{ String(item[props.labelField] ?? "") }}
              </span>
            </slot>
          </div>
          <tact-status-badge
            v-if="item[props.metaField]"
            size="xxs"
            color="neutral"
            variant="soft"
            :label="String(item[props.metaField])"
          />
        </div>
      </reorder-item>
    </reorder-group>
  </motion-config>
</template>
