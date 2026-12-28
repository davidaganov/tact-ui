<script setup lang="ts">
import { nextTick, provide, ref, watch } from "vue"
import { type FormField, formKey } from "../../composables/useFormControl"

const props = withDefaults(
  defineProps<{
    errors?: Record<string, string | undefined>
    validationMode?: "onSubmit" | "onChange" | "onBlur"
  }>(),
  { validationMode: "onSubmit", errors: undefined }
)
const emit = defineEmits<{
  submit: [values: Record<string, unknown>, event: SubmitEvent]
  reset: []
}>()
const form = ref<HTMLFormElement>()
const fields = new Set<FormField>()
const validate = () => Array.from(fields, (field) => field.validate()).every(Boolean)
const FOCUSABLE = "button, input, select, textarea, a[href], [tabindex]"
const focusInvalid = async () => {
  await nextTick()
  const invalid = form.value?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)')
  // A group of buttons takes no focus itself
  const target = invalid?.matches(FOCUSABLE) ? invalid : invalid?.querySelector(FOCUSABLE)
  if (target instanceof HTMLElement) target.focus()
}
let awaitingErrors = false
watch(
  () => props.errors,
  () => {
    if (awaitingErrors) void focusInvalid()
    awaitingErrors = false
  },
  { deep: true }
)
const handleSubmit = async (event: SubmitEvent) => {
  await nextTick()
  if (!validate()) return focusInvalid()
  const values = Object.fromEntries(
    Array.from(fields).flatMap((field) => {
      const name = field.name()
      return name ? [[name, field.value()]] : []
    })
  )
  awaitingErrors = true
  emit("submit", values, event)
}
const reset = () => {
  awaitingErrors = false
  fields.forEach((field) => field.reset())
  emit("reset")
}
provide(formKey, {
  register: (field) => {
    fields.add(field)
    return () => fields.delete(field)
  },
  errors: () => props.errors,
  mode: () => props.validationMode
})
defineExpose({ validate, reset, focusInvalid })
</script>
<template>
  <form
    ref="form"
    @submit.prevent="handleSubmit"
    @reset.prevent="reset"
  >
    <slot />
  </form>
</template>
