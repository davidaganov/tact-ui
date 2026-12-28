<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { cn } from "../../lib/cn"
import { formatMessage } from "../../lib/formatMessage"

const DEFAULT_LENGTH = 6

const props = withDefaults(
  defineProps<{
    modelValue?: string
    alphanumeric?: boolean
    length?: number
    disabled?: boolean
    error?: boolean
    success?: boolean
    autofocus?: boolean
  }>(),
  {
    modelValue: "",
    length: DEFAULT_LENGTH,
    disabled: false,
    error: false,
    success: false,
    autofocus: false
  }
)

const emit = defineEmits<{
  "update:modelValue": [value: string]
  complete: [code: string]
  focus: [index: number]
}>()

const { messages } = useUiKitConfig()

const sanitize = (value: string) => value.replace(props.alphanumeric ? /[^a-z0-9]/gi : /\D/g, "")
const digits = ref<string[]>(Array(props.length).fill(""))
const inputRefs = ref<(HTMLInputElement | null)[]>([])

const fullCode = computed(() => digits.value.join(""))

const setInputRef = (el: unknown, index: number) => {
  inputRefs.value[index] = el instanceof HTMLInputElement ? el : null
}

const focusInput = (index: number) => inputRefs.value[index]?.focus()
const selectInput = (index: number) => inputRefs.value[index]?.select()

const syncDigitsFromValue = (value?: string) => {
  const sanitized = sanitize(value || "").slice(0, props.length)
  const next = Array(props.length).fill("")
  for (let index = 0; index < sanitized.length; index++) {
    next[index] = sanitized[index] || ""
  }
  digits.value = next
}

const emitUpdate = () => {
  const current = fullCode.value
  emit("update:modelValue", current)
  if (current.length === props.length) {
    emit("complete", current)
  }
}

const handleFocus = (index: number) => {
  selectInput(index)
  emit("focus", index)
}

const handleInput = (event: Event, index: number) => {
  if (!(event.target instanceof HTMLInputElement)) return
  // One digit when typing, the whole code when the browser fills it in from an SMS
  let entered = sanitize(event.target.value).slice(0, props.length - index)
  // A digit typed next to the old one replaces it
  if (entered.length === 2) entered = entered.replace(digits.value[index] ?? "", "")

  digits.value[index] = entered[0] ?? ""
  for (let offset = 1; offset < entered.length; offset++) {
    digits.value[index + offset] = entered[offset]!
  }
  event.target.value = digits.value[index]!

  emitUpdate()

  if (entered && index < props.length - 1) {
    nextTick(() => {
      focusInput(Math.min(index + entered.length, props.length - 1))
    })
  }
}

const handleBackspace = (index: number) => {
  if (digits.value[index]) {
    digits.value[index] = ""
    emitUpdate()
    return
  }

  if (index > 0) {
    digits.value[index - 1] = ""
    emitUpdate()
    nextTick(() => {
      focusInput(index - 1)
    })
  }
}

const handlePaste = (event: ClipboardEvent) => {
  event.preventDefault()
  const pasteData = event.clipboardData?.getData("text") || ""
  const cleanDigits = sanitize(pasteData).slice(0, props.length)

  if (cleanDigits.length === 0) return

  const next = Array(props.length).fill("")
  for (let index = 0; index < cleanDigits.length; index++) {
    next[index] = cleanDigits[index] || ""
  }
  digits.value = next
  emitUpdate()

  const targetIndex = Math.min(cleanDigits.length - 1, props.length - 1)
  nextTick(() => {
    focusInput(targetIndex)
  })
}

watch(
  () => props.modelValue,
  (newVal) => {
    const cleanProp = sanitize(newVal || "").slice(0, props.length)
    if (cleanProp !== fullCode.value) {
      syncDigitsFromValue(cleanProp)
    }
  }
)

watch(
  () => props.length,
  (newLength) => {
    digits.value = Array(newLength).fill("")
    inputRefs.value = []
    syncDigitsFromValue(props.modelValue)
  }
)

defineExpose({
  focus: focusInput
})

syncDigitsFromValue(props.modelValue)

const code = computed({
  get: () => fullCode.value,
  set: (value) => {
    syncDigitsFromValue(value)
    emit("update:modelValue", value)
  }
})
const { controlId, labelId, fieldAttrs } = useFormControl(code, {
  isEmpty: () => fullCode.value.length < props.length
})
// One digit is enough to read the hint or the error
const inputAttrs = (index: number) =>
  index ? { ...fieldAttrs.value, "aria-describedby": undefined } : fieldAttrs.value

onMounted(() => {
  if (props.autofocus) {
    nextTick(() => {
      focusInput(0)
    })
  }
})
</script>

<template>
  <div
    role="group"
    class="flex flex-wrap justify-center gap-2"
    :aria-labelledby="labelId"
  >
    <input
      v-for="(_, index) in props.length"
      v-bind="inputAttrs(index)"
      :id="index ? undefined : controlId"
      :value="digits[index]"
      :autocomplete="index === 0 ? 'one-time-code' : 'off'"
      :maxlength="index === 0 ? props.length : 1"
      type="tel"
      :pattern="props.alphanumeric ? '[a-zA-Z0-9]*' : '[0-9]*'"
      :inputmode="props.alphanumeric ? 'text' : 'numeric'"
      :aria-invalid="props.error || Boolean(fieldAttrs['aria-invalid'])"
      :aria-label="formatMessage(messages.common.digit, { index: index + 1, count: props.length })"
      :class="
        cn(
          'border-border-200 bg-surface focus-visible:ring-primary aspect-square w-11 min-w-9 max-w-12 shrink-0 rounded-(--ui-input-radius) border text-center text-lg font-semibold focus-visible:ring-2 focus-visible:outline-none sm:w-12 sm:text-xl',
          'aria-invalid:border-danger',
          props.error && 'border-danger bg-danger-light text-danger-ink',
          props.success && 'border-success bg-success-light text-success-ink'
        )
      "
      :disabled="props.disabled"
      :key="index"
      :ref="(el) => setInputRef(el, index)"
      @focus="handleFocus(index)"
      @input="handleInput($event, index)"
      @paste="handlePaste"
      @keydown.backspace.prevent="handleBackspace(index)"
    />
  </div>
</template>
