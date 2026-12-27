<script setup lang="ts">
import { useUiParts } from "../../composables/useUiParts"
import type { ActivityEntry, UiParts } from "../../types"

const props = defineProps<{ ui?: UiParts<"ActivityFeed">; items: readonly ActivityEntry[] }>()

const part = useUiParts("ActivityFeed", props)
</script>
<template>
  <ol :class="part('root', 'space-y-4')">
    <li
      v-for="item in props.items"
      :key="item.id"
      :class="part('item', 'flex items-start gap-3')"
    >
      <slot
        name="marker"
        :item="item"
      >
        <span
          :class="
            part('marker', 'mt-1.5 size-2 shrink-0 rounded-xs bg-primary ring-4 ring-primary-50')
          "
        />
      </slot>
      <div :class="part('body', 'min-w-0 flex-1 text-sm wrap-anywhere')">
        <slot :item="item">
          <div class="flex flex-wrap justify-between gap-1">
            <span class="font-medium">{{ item.title }}</span>
            <span
              v-if="item.time"
              class="text-xs text-fg-500"
            >
              {{ item.time }}
            </span>
          </div>
          <p
            v-if="item.detail"
            class="text-body-sm mt-1 text-fg-700"
          >
            {{ item.detail }}
          </p>
        </slot>
      </div>
    </li>
    <li v-if="!props.items.length && $slots.empty"><slot name="empty" /></li>
  </ol>
</template>
