<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from "vue"
import { X } from "@lucide/vue"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { navigateButtonGroup } from "../../lib/buttonGroup"
import type { UiParts } from "../../types"

defineOptions({ inheritAttrs: false })

const props = defineProps<{ label: string; disabled?: boolean; ui?: UiParts<"TagGroup"> }>()
const tags = defineModel<string[]>({ default: () => [] })
const { groupAttrs } = useFormControl(tags, { isRoot: true, isNamed: () => true })
const emit = defineEmits<{ remove: [tags: string[]] }>()
const { messages } = useUiKitConfig()
const part = useUiParts("TagGroup", props)
const group = useTemplateRef("group")
const focused = ref(0)
const tabStop = computed(() => Math.min(focused.value, tags.value.length - 1))
const remove = async (index: number) => {
  if (props.disabled) return
  const removed = tags.value[index]
  tags.value = tags.value.filter((_, pos) => pos !== index)
  emit("remove", [removed])
  focused.value = Math.min(index, Math.max(0, tags.value.length - 1))
  await nextTick()
  const target =
    group.value?.querySelector<HTMLButtonElement>('button[tabindex="0"]') ?? group.value
  target?.focus()
}
</script>
<template>
  <div
    v-bind="{ ...$attrs, ...groupAttrs }"
    ref="group"
    role="group"
    tabindex="-1"
    :aria-label="props.label"
    :class="part('root', 'flex flex-wrap gap-2')"
    @keydown="navigateButtonGroup"
  >
    <span
      v-for="(tag, index) in tags"
      :key="tag"
      :class="
        part(
          'item',
          'inline-flex h-(--ui-control-h-sm) max-w-full items-center gap-1 rounded-(--ui-input-radius) bg-surface-100 ps-(--ui-control-px-sm) text-sm text-fg focus-within:ring-2 focus-within:ring-primary'
        )
      "
    >
      <span class="truncate">{{ tag }}</span>
      <button
        type="button"
        data-group-item
        :disabled="props.disabled"
        :tabindex="index === tabStop ? 0 : -1"
        :aria-label="messages.common.clear + ' ' + tag"
        :class="
          part(
            'remove',
            'inline-flex h-full aspect-square shrink-0 cursor-pointer items-center justify-center rounded-[inherit] text-fg-700 hover:text-danger-ink focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary disabled:cursor-not-allowed'
          )
        "
        @focus="focused = index"
        @keydown.delete.prevent="() => remove(index)"
        @click="() => remove(index)"
      >
        <x
          aria-hidden="true"
          :size="14"
        />
      </button>
    </span>
  </div>
</template>
