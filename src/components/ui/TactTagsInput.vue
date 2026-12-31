<script setup lang="ts">
import { computed, type HTMLAttributes, useTemplateRef } from "vue"
import {
  TagsInputInput,
  TagsInputItem,
  TagsInputItemDelete,
  TagsInputItemText,
  TagsInputRoot
} from "reka-ui"
import { X } from "@lucide/vue"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import type { InputSize, UiParts } from "../../types"

defineOptions({ inheritAttrs: false })
const props = withDefaults(
  defineProps<{
    id?: string
    name?: string
    placeholder?: string
    delimiter?: string | RegExp
    max?: number
    disabled?: boolean
    addOnBlur?: boolean
    size?: InputSize
    class?: HTMLAttributes["class"]
    ui?: UiParts<"TagsInput">
  }>(),
  {
    size: "md",
    delimiter: undefined,
    id: undefined,
    name: undefined,
    placeholder: undefined,
    max: undefined,
    class: undefined,
    ui: undefined
  }
)
const model = defineModel<string[]>({ default: () => [] })
const emit = defineEmits<{ invalid: [value: string] }>()
const part = useUiParts("TagsInput", props)
const { messages } = useUiKitConfig()
const input = useTemplateRef("input")
const focusInput = () => input.value?.$el.focus()
const resetDraft = () => {
  if (input.value) input.value.$el.value = ""
}
const { controlId, fieldAttrs } = useFormControl(model, {
  id: () => props.id,
  reset: resetDraft
})
const sizing = computed(
  () =>
    ({
      sm: "[--height:var(--ui-control-h-sm)] [--inset:var(--ui-control-inset-sm)]",
      md: "[--height:var(--ui-control-h-md)] [--inset:var(--ui-control-inset-md)]",
      lg: "[--height:var(--ui-control-h-lg)] [--inset:var(--ui-control-inset-lg)]"
    })[props.size]
)
const separators = /[,;\n]/
const trim = (value: string) => value.trim()
const handleInvalid = (value: unknown) => emit("invalid", String(value))
</script>
<template>
  <tags-input-root
    v-model="model"
    data-ui-field="outlined"
    add-on-paste
    :id="controlId"
    :name="props.name"
    :max="props.max"
    :disabled="props.disabled"
    :add-on-blur="props.addOnBlur"
    :delimiter="props.delimiter ?? separators"
    :convert-value="trim"
    :class="
      part(
        'root',
        'flex min-w-0 flex-wrap items-center gap-1 min-h-(--height) p-[calc(var(--inset)-1px)] rounded-[min(var(--ui-input-radius),var(--ui-radius-lg))] border border-border-200 bg-(--ui-field-bg) focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 has-aria-invalid:border-danger has-aria-invalid:bg-danger-light data-disabled:opacity-50',
        sizing,
        props.class
      )
    "
    @invalid="handleInvalid"
  >
    <tags-input-item
      v-for="tag in model"
      data-ui-chip
      :key="tag"
      :value="tag"
      :class="
        part(
          'item',
          'inline-flex max-w-full items-center gap-1 ps-2 text-sm bg-primary-50 text-fg h-[calc(var(--height)-2*var(--inset))] rounded-[max(0px,calc(min(var(--ui-input-radius),var(--ui-radius-lg))-var(--inset)))] data-[state=active]:ring-2 data-[state=active]:ring-primary'
        )
      "
    >
      <tags-input-item-text class="truncate" />
      <tags-input-item-delete
        @click="focusInput"
        :aria-label="messages.common.clear + ' ' + tag"
        :disabled="props.disabled"
        :class="
          part(
            'remove',
            'inline-flex h-full aspect-square shrink-0 cursor-pointer items-center justify-center text-fg-700 hover:text-danger-ink focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed'
          )
        "
      >
        <x
          aria-hidden="true"
          :size="14"
        />
      </tags-input-item-delete>
    </tags-input-item>
    <tags-input-input
      ref="input"
      v-bind="{ ...$attrs, ...fieldAttrs }"
      :placeholder="props.placeholder"
      :class="
        part(
          'input',
          'min-w-0 flex-1 basis-24 px-2 text-sm ios-field-text text-fg bg-transparent outline-none placeholder:text-fg-500 disabled:cursor-not-allowed'
        )
      "
    />
  </tags-input-root>
</template>
