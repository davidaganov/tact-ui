<script setup lang="ts">
import { computed } from "vue"
import { TreeItem, TreeRoot } from "reka-ui"
import { ChevronRight } from "@lucide/vue"
import { useFormControl } from "../../composables/useFormControl"
import { useUiParts } from "../../composables/useUiParts"
import type { TreeNode, UiParts } from "../../types"

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  items: TreeNode[]
  label: string
  disabled?: boolean
  ui?: UiParts<"Tree">
}>()
const model = defineModel<string>({ default: "" })
const { controlId, fieldAttrs } = useFormControl(model, { isRoot: true })
const expanded = defineModel<string[]>("expanded", { default: () => [] })
const part = useUiParts("Tree", props)
const getKey = (item: TreeNode) => item.value
const children = (item: TreeNode) => (item.children?.length ? item.children : undefined)
const find = (items: TreeNode[], key: string): TreeNode | undefined => {
  for (const item of items) {
    if (item.value === key) return item
    const child = item.children && find(item.children, key)
    if (child) return child
  }
  return undefined
}
const selected = computed(() => (model.value ? find(props.items, model.value) : undefined))
const select = (item: TreeNode | undefined) => {
  model.value = item?.value ?? ""
}
</script>
<template>
  <tree-root
    v-slot="{ flattenItems }"
    v-bind="{ ...$attrs, ...fieldAttrs }"
    :id="controlId"
    v-model:expanded="expanded"
    :model-value="selected"
    :items="props.items"
    :get-key="getKey"
    :get-children="children"
    :aria-label="props.label"
    :disabled="props.disabled"
    :class="
      part(
        'root',
        'min-w-0 rounded-(--ui-card-radius) border border-border-200 bg-surface p-2 text-sm text-fg'
      )
    "
    @update:model-value="select"
  >
    <transition-group
      name="ui-tree"
      tag="div"
    >
      <div
        v-for="item in flattenItems"
        :key="item._id"
        class="ui-tree-row"
      >
        <div class="min-h-0 min-w-0 overflow-clip">
          <tree-item
            v-bind="item.bind"
            v-slot="{ isExpanded, isSelected }"
            :disabled="item.value.disabled"
            :style="{ paddingInlineStart: (item.level - 1) * 16 + 8 + 'px' }"
            :class="
              part(
                'item',
                'flex min-h-(--ui-control-h-sm) cursor-pointer items-center gap-2 rounded-[max(0px,calc(var(--ui-card-radius)-4px))] pe-2 transition-colors hover:bg-surface-100 aria-selected:bg-primary-50 aria-selected:font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary data-disabled:cursor-not-allowed data-disabled:text-fg-500'
              )
            "
          >
            <chevron-right
              aria-hidden="true"
              :size="16"
              class="shrink-0 motion-safe:transition-transform motion-safe:duration-(--ui-dur) ease-(--ui-ease)"
              :class="!item.hasChildren ? 'invisible' : isExpanded ? 'rotate-90' : 'rtl:rotate-180'"
            />
            <slot
              :item="item.value"
              :expanded="isExpanded"
              :selected="isSelected"
            >
              <span class="truncate">{{ item.value.label }}</span>
            </slot>
          </tree-item>
        </div>
      </div>
    </transition-group>
  </tree-root>
</template>
