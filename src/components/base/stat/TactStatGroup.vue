<script setup lang="ts" generic="TKey extends string, TAllKey extends TKey | null = null">
import { computed } from "vue"
import type { StatGroupItem } from "../../../types"
import TactStatWidget from "./TactStatWidget.vue"

const COLUMN_CLASSES: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
  5: "sm:grid-cols-5",
  6: "sm:grid-cols-3 lg:grid-cols-6"
}

const props = withDefaults(
  defineProps<{
    items: StatGroupItem<TKey>[]
    activeKey: TKey | TAllKey | null
    allKey?: TAllKey
    columns?: number
    static?: boolean
  }>(),
  {
    allKey: undefined,
    columns: 4,
    static: false
  }
)

const emit = defineEmits<{
  (e: "update:active-key", key: TKey | TAllKey): void
}>()

const gridClass = computed(() => {
  const columns = Math.min(Math.max(props.columns, 2), 6)
  return COLUMN_CLASSES[columns]
})

const isItemStatic = (item: StatGroupItem<TKey>) => Boolean(props.static || item.static)

const selectItem = (item: StatGroupItem<TKey>) => {
  if (isItemStatic(item)) return
  if (props.activeKey === item.key) {
    emit("update:active-key", (props.allKey !== undefined ? props.allKey : null) as TAllKey)
    return
  }
  emit("update:active-key", item.key)
}
</script>

<template>
  <div
    :class="[
      'flex gap-2.5 overflow-x-auto pb-1 sm:grid sm:gap-3 sm:overflow-visible sm:pb-0',
      gridClass
    ]"
  >
    <tact-stat-widget
      v-for="stat in props.items"
      :key="stat.key"
      :icon="stat.icon"
      :label="stat.label"
      :count="stat.count"
      :loading="stat.loading"
      :static="isItemStatic(stat)"
      :active="!isItemStatic(stat) && props.activeKey === stat.key"
      :icon-bg="stat.iconBg"
      :icon-color="stat.iconColor"
      :active-bg="stat.activeBg"
      :active-border="stat.activeBorder"
      @click="selectItem(stat)"
    />
  </div>
</template>
