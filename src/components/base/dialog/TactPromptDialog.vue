<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from "vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import type { ButtonVariant } from "../../../types"
import TactButton from "../../ui/TactButton.vue"
import TactInput from "../../ui/TactInput.vue"
import TactModal from "./TactModal.vue"

const open = defineModel<boolean>({ default: false })

const props = withDefaults(
  defineProps<{
    title: string
    message?: string
    inputLabel?: string
    placeholder?: string
    defaultValue?: string
    confirmText?: string
    cancelText?: string
    confirmColor?: "primary" | "danger"
    confirmVariant?: ButtonVariant
    maxWidth?: string
    validate?: (value: string) => string | null | undefined | Promise<string | null | undefined>
  }>(),
  {
    message: undefined,
    inputLabel: undefined,
    placeholder: "",
    defaultValue: "",
    confirmText: undefined,
    cancelText: undefined,
    confirmColor: "primary",
    confirmVariant: "solid",
    maxWidth: "max-w-md",
    validate: undefined
  }
)

const emit = defineEmits<{
  submit: [value: string]
  cancel: []
}>()

const { messages } = useUiKitConfig()
const formId = useId()

const inputRef = ref<InstanceType<typeof TactInput> | null>(null)
const inputVal = ref<string | number>("")
const errorMsg = ref<string | undefined>(undefined)

const confirmLabel = computed(() => props.confirmText ?? messages.value.common.confirm)
const cancelLabel = computed(() => props.cancelText ?? messages.value.common.cancel)

const focusAndSelect = () => {
  const exposed = inputRef.value
  if (!exposed) return
  exposed.focus()
  const target = exposed.input
  const el = target && "$el" in target ? target.$el : target
  if (el instanceof HTMLInputElement) el.select()
}

const handleSubmit = async () => {
  const trimmed = String(inputVal.value).trim()
  if (props.validate) {
    const error = await props.validate(trimmed)
    if (error) {
      errorMsg.value = error
      return
    }
  }
  errorMsg.value = undefined
  open.value = false
  emit("submit", trimmed)
}

const handleCancel = () => {
  open.value = false
  emit("cancel")
}

watch(open, (isOpen) => {
  if (isOpen) {
    inputVal.value = props.defaultValue ?? ""
    errorMsg.value = undefined
    void nextTick(focusAndSelect)
  }
})
</script>

<template>
  <tact-modal
    v-model="open"
    :title="props.title"
    :max-width="props.maxWidth"
  >
    <form
      :id="formId"
      class="flex flex-col gap-4"
      @submit.prevent="handleSubmit"
    >
      <p
        v-if="props.message"
        class="text-fg-500 text-xs leading-relaxed"
      >
        {{ props.message }}
      </p>

      <tact-input
        ref="inputRef"
        v-model="inputVal"
        size="sm"
        :label="props.inputLabel ?? props.title"
        :label-position="props.inputLabel ? 'above' : 'hidden'"
        :placeholder="props.placeholder"
        :error="errorMsg"
      />
    </form>

    <template #footer>
      <tact-button
        color="neutral"
        variant="ghost"
        size="sm"
        @click="handleCancel"
      >
        {{ cancelLabel }}
      </tact-button>
      <tact-button
        type="submit"
        size="sm"
        :form="formId"
        :color="props.confirmColor"
        :variant="props.confirmVariant"
      >
        {{ confirmLabel }}
      </tact-button>
    </template>
  </tact-modal>
</template>
