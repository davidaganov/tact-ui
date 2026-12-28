<script setup lang="ts">
import { computed } from "vue"
import TactButton from "../components/ui/TactButton.vue"
import TactFormField from "../components/ui/TactFormField.vue"
import TactInput from "../components/ui/TactInput.vue"
import TactNumberField from "../components/ui/TactNumberField.vue"
import TactSelect from "../components/ui/TactSelect.vue"
import TactSwitch from "../components/ui/TactSwitch.vue"
import { useUiKitConfig } from "../composables/useUiKitConfig"
import { formatMessage } from "../lib/formatMessage"
import TactSchemaForm from "./TactSchemaForm.vue"
import type { ZodLikeSchema } from "./zodSchema"

interface AutoFieldDescriptor {
  name: string
  label: string
  kind: "text" | "email" | "number" | "boolean" | "select"
  required: boolean
  /** What an empty optional field gives to the schema, an empty string would not pass it */
  empty: null | undefined
  initial?: unknown
  hint?: string
  options?: { value: string; label: string }[]
}

const props = withDefaults(
  defineProps<{
    schema: ZodLikeSchema<Record<string, unknown>>
    initialValues?: Record<string, unknown>
    serverErrors?: Record<string, string | undefined>
    submitLabel?: string
    showReset?: boolean
  }>(),
  {
    initialValues: () => ({}),
    serverErrors: undefined,
    submitLabel: undefined,
    showReset: true
  }
)

const { messages } = useUiKitConfig()
const formsText = computed(() => messages.value.forms)
const resolvedSubmitLabel = computed(() => props.submitLabel ?? formsText.value?.submit ?? "Submit")

const emit = defineEmits<{
  submit: [values: Record<string, unknown>]
  invalid: [errors: Partial<Record<string, string>>]
}>()

const humanize = (key: string) =>
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/^./, (c) => c.toUpperCase())

const unwrapField = (raw: unknown) => {
  let current = raw as Record<string, unknown> | undefined
  let required = true
  let empty: null | undefined
  let initial: unknown
  let hint: string | undefined

  for (let i = 0; i < 6 && current; i++) {
    const def =
      (current._zod as { def?: Record<string, unknown> } | undefined)?.def ??
      (current._def as Record<string, unknown> | undefined)
    if (typeof current.description === "string") hint = current.description
    if (typeof def?.description === "string") hint = def.description
    const typeName = String(def?.type ?? def?.typeName ?? "")
    if (
      typeName === "optional" ||
      typeName === "ZodOptional" ||
      typeName === "nullable" ||
      typeName === "ZodNullable"
    ) {
      required = false
      if (/nullable/i.test(typeName)) empty = null
      current = (def?.innerType ?? def?.in) as Record<string, unknown> | undefined
      continue
    }
    if (typeName === "default" || typeName === "ZodDefault") {
      required = false
      // Zod 3 has a function here
      const value = def?.defaultValue
      initial = typeof value === "function" ? value() : value
      current = def?.innerType as Record<string, unknown> | undefined
      continue
    }
    break
  }
  return { node: current, settings: { required, empty, initial, hint } }
}

const fields = computed<AutoFieldDescriptor[]>(() => {
  const s = props.schema as unknown as {
    shape?: Record<string, unknown>
    _zod?: { def?: { shape?: Record<string, unknown> } }
    _def?: { shape?: Record<string, unknown> | (() => Record<string, unknown>) }
  }
  const shape =
    s.shape ??
    s._zod?.def?.shape ??
    (typeof s._def?.shape === "function" ? s._def.shape() : s._def?.shape) ??
    {}

  return Object.entries(shape).map(([name, raw]) => {
    const { node, settings } = unwrapField(raw)
    const def =
      (node?._zod as { def?: Record<string, unknown> } | undefined)?.def ??
      (node?._def as Record<string, unknown> | undefined)
    const typeName = String(def?.type ?? def?.typeName ?? "string")

    if (typeName === "boolean" || typeName === "ZodBoolean") {
      return { name, label: humanize(name), kind: "boolean", ...settings }
    }
    if (typeName === "number" || typeName === "ZodNumber" || typeName === "int") {
      return { name, label: humanize(name), kind: "number", ...settings }
    }
    if (typeName === "enum" || typeName === "ZodEnum") {
      const entries = def?.entries as Record<string, string> | undefined
      const rawValues = entries
        ? Object.values(entries)
        : ((def?.values as string[] | undefined) ?? [])
      return {
        name,
        label: humanize(name),
        kind: "select",
        ...settings,
        options: rawValues.map((v) => ({ value: String(v), label: humanize(String(v)) }))
      }
    }
    const isEmail = name.toLowerCase().includes("email") || String(def?.format ?? "") === "email"
    return {
      name,
      label: humanize(name),
      kind: isEmail ? "email" : "text",
      ...settings
    }
  })
})

const mergedInitial = computed(() => {
  const base: Record<string, unknown> = {}
  for (const f of fields.value) {
    if (f.initial !== undefined) base[f.name] = f.initial
    else if (f.kind === "boolean") base[f.name] = false
    else if (!f.required) base[f.name] = f.empty
    else if (f.kind === "select") base[f.name] = f.options?.[0]?.value ?? ""
    else if (f.kind === "number") base[f.name] = 0
    else base[f.name] = ""
  }
  return { ...base, ...props.initialValues }
})

const optionsOf = ({ required, options = [] }: AutoFieldDescriptor) =>
  required
    ? options
    : [{ value: "", label: formsText.value?.notSelected ?? "Not selected" }, ...options]

const readValue = (field: AutoFieldDescriptor, value: string | number | null) =>
  !field.required && (value === "" || value === null) ? field.empty : value

const handleSubmit = (values: Record<string, unknown>) => {
  emit("submit", values)
}

const handleInvalid = (errors: Partial<Record<string, string>>) => {
  emit("invalid", errors)
}
</script>

<template>
  <tact-schema-form
    :schema="props.schema"
    :initial-values="mergedInitial"
    :server-errors="props.serverErrors"
    @submit="handleSubmit"
    @invalid="handleInvalid"
  >
    <template #default="{ values, errors, setFieldValue }">
      <div class="space-y-3.5">
        <tact-form-field
          v-for="field in fields"
          :key="field.name"
          :name="field.name"
          :label="field.kind === 'boolean' ? undefined : field.label"
          :hint="field.hint"
          :required="field.required && field.kind !== 'boolean'"
          :error="errors[field.name]"
        >
          <tact-switch
            v-if="field.kind === 'boolean'"
            :model-value="Boolean(values[field.name])"
            :label="field.label"
            @update:model-value="(val) => setFieldValue(field.name, val)"
          />
          <tact-number-field
            v-else-if="field.kind === 'number'"
            :model-value="values[field.name] == null ? null : Number(values[field.name])"
            @update:model-value="(val) => setFieldValue(field.name, readValue(field, val))"
          />
          <tact-select
            v-else-if="field.kind === 'select'"
            width="w-full"
            :label="field.label"
            hide-label
            :model-value="String(values[field.name] ?? '')"
            :options="optionsOf(field)"
            @update:model-value="(val) => setFieldValue(field.name, readValue(field, val))"
          />
          <tact-input
            v-else
            :type="field.kind === 'email' ? 'email' : 'text'"
            :model-value="String(values[field.name] ?? '')"
            :placeholder="
              formatMessage(formsText?.enter ?? 'Enter {field}...', {
                field: field.label.toLowerCase()
              })
            "
            @update:model-value="(val) => setFieldValue(field.name, readValue(field, val))"
          />
        </tact-form-field>

        <div class="flex items-center gap-2 pt-1">
          <tact-button type="submit">
            {{ resolvedSubmitLabel }}
          </tact-button>
          <tact-button
            v-if="props.showReset"
            type="reset"
            color="neutral"
            variant="outline"
          >
            {{ messages.common.reset }}
          </tact-button>
        </div>
      </div>
    </template>
  </tact-schema-form>
</template>
