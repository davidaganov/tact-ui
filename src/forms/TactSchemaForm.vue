<script setup lang="ts" generic="TValues extends Record<string, unknown>">
import { type GenericObject, type TypedSchema, useForm } from "vee-validate"
import { nextTick, ref, watch } from "vue"
import { toZodTypedSchema, type ZodLikeSchema } from "./zodSchema"

const props = withDefaults(
  defineProps<{
    schema: ZodLikeSchema<TValues> | TypedSchema<TValues, TValues>
    initialValues?: Partial<TValues>
    serverErrors?: Record<string, string | undefined>
    validateOnMount?: boolean
    ariaLabel?: string
  }>(),
  {
    initialValues: undefined,
    serverErrors: undefined,
    validateOnMount: false,
    ariaLabel: undefined
  }
)

const emit = defineEmits<{
  submit: [values: TValues]
  invalid: [errors: Partial<Record<string, string>>]
  reset: []
}>()

const formRef = ref<HTMLFormElement>()

const isTyped = (
  schema: ZodLikeSchema<TValues> | TypedSchema<TValues, TValues>
): schema is TypedSchema<TValues, TValues> =>
  "__type" in schema && schema.__type === "VVTypedSchema"

const validationSchema = isTyped(props.schema)
  ? props.schema
  : toZodTypedSchema(props.schema as ZodLikeSchema<GenericObject>)

const { values, errors, meta, isSubmitting, handleSubmit, resetForm, setErrors, setFieldValue } =
  useForm<GenericObject>({
    validationSchema: validationSchema as TypedSchema<GenericObject, GenericObject>,
    initialValues: props.initialValues as GenericObject | undefined,
    validateOnMount: props.validateOnMount
  })

// Data that is loaded later. An object literal in a template is a new one on every render, so only
// other contents count. What somebody has typed already stays.
watch(
  () => JSON.stringify(props.initialValues),
  () => {
    if (meta.value.dirty) return
    resetForm({ values: { ...props.initialValues } as GenericObject }, { force: true })
  }
)

const focusFirstInvalid = async () => {
  await nextTick()
  const invalid = formRef.value?.querySelector<HTMLElement>(
    '[aria-invalid="true"]:not(:disabled), [data-invalid="true"] input, [data-invalid="true"] textarea'
  )
  invalid?.focus()
}

const onSubmit = handleSubmit(
  (validValues) => {
    emit("submit", validValues as TValues)
  },
  (context) => {
    emit("invalid", context.errors as Partial<Record<string, string>>)
    void focusFirstInvalid()
  }
)

const handleReset = () => {
  resetForm()
  emit("reset")
}

const updateField = (name: string, value: unknown) => {
  setFieldValue(name, value)
}

watch(
  () => props.serverErrors,
  (next) => {
    if (!next) return
    const mapped: Record<string, string> = {}
    for (const [key, message] of Object.entries(next)) {
      if (message) mapped[key] = message
    }
    setErrors(mapped)
    if (Object.keys(mapped).length > 0) void focusFirstInvalid()
  },
  { deep: true }
)

defineExpose({
  submit: onSubmit,
  reset: handleReset,
  setErrors,
  setFieldValue: updateField,
  focusFirstInvalid
})
</script>

<template>
  <form
    ref="formRef"
    novalidate
    class="w-full min-w-0"
    :aria-label="props.ariaLabel"
    @submit="onSubmit"
    @reset.prevent="handleReset"
  >
    <slot
      :values="values"
      :errors="errors"
      :meta="meta"
      :is-submitting="isSubmitting"
      :set-field-value="updateField"
      :reset="handleReset"
    />
  </form>
</template>
