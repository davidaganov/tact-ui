<script setup lang="ts" generic="T extends TabStripOption">
import { computed, useId } from "vue"
import type {
  TabStripOption,
  TabStripRounded,
  TabStripSize,
  TabStripVariant,
  UiParts
} from "../../types"
import TactTabStrip from "./TactTabStrip.vue"

const props = withDefaults(
  defineProps<{
    options: readonly T[]
    defaultValue?: string
    variant?: TabStripVariant
    rounded?: TabStripRounded
    size?: TabStripSize
    ui?: UiParts<"TabStrip">
    label?: string
    /** `false` removes the content of a panel while another tab is selected */
    keepMounted?: boolean
  }>(),
  {
    defaultValue: undefined,
    variant: undefined,
    rounded: undefined,
    size: undefined,
    ui: undefined,
    label: undefined,
    keepMounted: true
  }
)
const model = defineModel<string>()
const id = useId()
const options = computed(() =>
  (props.options ?? []).map((option, index) => ({
    ...option,
    id: `${id}-tab-${index}`,
    panelId: `${id}-panel-${index}`
  }))
)
const selected = computed(() => {
  const value = model.value ?? props.defaultValue
  return options.value.find((option) => option.value === value)?.value ?? options.value[0]?.value
})
</script>

<template>
  <div class="min-w-0">
    <tact-tab-strip
      v-if="selected !== undefined"
      :model-value="selected"
      :options="options"
      :variant="props.variant"
      :rounded="props.rounded"
      :size="props.size"
      :ui="props.ui"
      :aria-label="props.label"
      @update:model-value="model = $event"
    />
    <div
      v-for="option in options"
      v-show="option.value === selected"
      :id="option.panelId"
      :key="option.value"
      role="tabpanel"
      :aria-labelledby="option.id"
      tabindex="0"
    >
      <slot
        v-if="props.keepMounted || option.value === selected"
        name="panel"
        :item="option"
      />
    </div>
  </div>
</template>
