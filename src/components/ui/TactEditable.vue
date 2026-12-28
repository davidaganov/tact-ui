<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from "vue"
import { Check, Pencil, X } from "@lucide/vue"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"
import TactButton from "./TactButton.vue"
import TactInput from "./TactInput.vue"

const props = defineProps<{
  label: string
  disabled?: boolean
  placeholder?: string
  save?: (value: string) => void | Promise<void>
  errorMessage?: string
  ui?: UiParts<"Editable">
}>()
const model = defineModel<string>({ default: "" })
const { controlId, fieldAttrs, groupAttrs } = useFormControl(model, { isNamed: () => true })
const emit = defineEmits<{ commit: [value: string]; cancel: []; error: [reason: unknown] }>()
const { messages } = useUiKitConfig()
const part = useUiParts("Editable", props)
const trigger = useTemplateRef("trigger")
const input = useTemplateRef("input")
const editing = ref(false)
const pending = ref(false)
const draft = ref("")
const error = ref("")
const start = async () => {
  draft.value = model.value
  error.value = ""
  editing.value = true
  await nextTick()
  input.value?.focus()
}
const close = async () => {
  editing.value = false
  await nextTick()
  trigger.value?.focus()
}
const cancel = () => {
  if (pending.value) return
  emit("cancel")
  void close()
}
const commit = async (event: Event) => {
  if (pending.value || props.disabled || (event instanceof KeyboardEvent && event.isComposing))
    return
  event.preventDefault()
  error.value = ""
  pending.value = true
  try {
    await props.save?.(draft.value)
    model.value = draft.value
    emit("commit", draft.value)
    await close()
  } catch (reason) {
    error.value =
      props.errorMessage ||
      (reason instanceof Error
        ? reason.message
        : (messages.value.common.saveFailed ?? messages.value.common.save))
    emit("error", reason)
  } finally {
    pending.value = false
    await nextTick()
    if (editing.value) input.value?.focus()
  }
}
</script>
<template>
  <div :class="part('root', 'min-w-0 text-sm text-fg')">
    <button
      v-if="!editing"
      v-bind="groupAttrs"
      ref="trigger"
      type="button"
      :disabled="props.disabled"
      :aria-label="messages.common.edit + ' ' + props.label + ' ' + model"
      class="flex w-full min-h-(--ui-control-h-sm) cursor-pointer items-center justify-between gap-2 rounded-(--ui-button-radius) px-(--ui-control-px-sm) text-start hover:bg-surface-100 focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:text-fg-500"
      @click="start"
    >
      <span class="truncate">{{ model || props.placeholder || props.label }}</span>
      <pencil
        :size="14"
        aria-hidden="true"
        class="shrink-0 text-fg-500"
      />
    </button>
    <div
      v-else
      class="flex items-start gap-2"
      @keydown.esc.stop.prevent="cancel"
    >
      <tact-input
        v-bind="fieldAttrs"
        :id="controlId"
        ref="input"
        v-model="draft"
        size="sm"
        :class="part('input', 'min-w-0 flex-1')"
        :aria-label="props.label"
        :disabled="pending || props.disabled"
        :error="error"
        @keydown.enter="commit"
      />
      <div :class="part('actions', 'flex gap-1')">
        <tact-button
          size="sm"
          :icon="Check"
          :aria-label="messages.common.save"
          :disabled="pending || props.disabled"
          :loading="pending"
          @click="commit"
        />
        <tact-button
          variant="ghost"
          size="sm"
          :icon="X"
          :aria-label="messages.common.cancel"
          :disabled="pending"
          @click="cancel"
        />
      </div>
    </div>
  </div>
</template>
