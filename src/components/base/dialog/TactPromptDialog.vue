<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from "vue"
import { Loader2 } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import type { ButtonVariant } from "../../../types"
import TactButton from "../../ui/TactButton.vue"
import TactIcon from "../../ui/TactIcon.vue"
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
const checking = ref(false)
// Changes whenever the dialog opens or closes, so the result of an earlier check can be told apart
let session = 0

const confirmLabel = computed(() => props.confirmText ?? messages.value.common.confirm)
const cancelLabel = computed(() => props.cancelText ?? messages.value.common.cancel)

// The first control of the dialog is its close button
const handleOpenAutoFocus = (event: Event) => {
  const exposed = inputRef.value
  if (!exposed) return
  event.preventDefault()
  exposed.focus()
  const target = exposed.input
  const el = target && "$el" in target ? target.$el : target
  if (el instanceof HTMLInputElement) el.select()
}

/** Resolves to `false` when the value is wrong or the dialog was closed during the check. */
const isValid = async (validate: NonNullable<typeof props.validate>, value: string) => {
  const current = session
  checking.value = true
  try {
    const error = await validate(value)
    if (current !== session) return false
    errorMsg.value = error || undefined
    // The confirm button was disabled during the check and has lost the focus
    if (error) void nextTick(() => inputRef.value?.focus())
    return !error
  } finally {
    if (current === session) checking.value = false
  }
}

const handleSubmit = async () => {
  // The form stays on the page while the dialog fades out
  if (checking.value || !open.value) return
  const trimmed = String(inputVal.value).trim()
  if (props.validate && !(await isValid(props.validate, trimmed))) return
  open.value = false
  emit("submit", trimmed)
}

const handleCancel = () => {
  open.value = false
  emit("cancel")
}

// Escape, the cross and a click outside answer the question too
const handleOpenUpdate = (value: boolean) => {
  if (value) open.value = true
  else handleCancel()
}

watch(
  open,
  (isOpen) => {
    session += 1
    checking.value = false
    if (!isOpen) return
    inputVal.value = props.defaultValue ?? ""
    errorMsg.value = undefined
  },
  { immediate: true }
)
</script>

<template>
  <tact-modal
    :model-value="open"
    :title="props.title"
    :max-width="props.maxWidth"
    @update:model-value="handleOpenUpdate"
    @open-auto-focus="handleOpenAutoFocus"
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
        :loading="checking"
      >
        <template
          v-if="checking"
          #icon-left
        >
          <tact-icon
            class="animate-spin"
            :icon="Loader2"
            :size="14"
          />
        </template>
        {{ confirmLabel }}
      </tact-button>
    </template>
  </tact-modal>
</template>
