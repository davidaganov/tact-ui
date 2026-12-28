<script setup lang="ts">
import { computed, ref } from "vue"
import TactButton from "../components/ui/TactButton.vue"
import TactFormField from "../components/ui/TactFormField.vue"
import TactInput from "../components/ui/TactInput.vue"
import TactNumberField from "../components/ui/TactNumberField.vue"
import TactSelect from "../components/ui/TactSelect.vue"
import TactSwitch from "../components/ui/TactSwitch.vue"
import { useUiKitConfig } from "../composables/useUiKitConfig"
import TactSchemaForm from "./TactSchemaForm.vue"
import type { ZodLikeSchema } from "./zodSchema"

interface AutoFieldDescriptor {
  name: string
  label: string
  kind: "text" | "email" | "number" | "boolean" | "select"
  required: boolean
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
const resolvedSubmitLabel = computed(
  () => props.submitLabel ?? messages.value.forms?.submit ?? "Submit"
)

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
      current = (def?.innerType ?? def?.in) as Record<string, unknown> | undefined
      continue
    }
    if (typeName === "default" || typeName === "ZodDefault") {
      required = false
      current = def?.innerType as Record<string, unknown> | undefined
      continue
    }
    break
  }
  return { node: current, required, hint }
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
    const { node, required, hint } = unwrapField(raw)
    const def =
      (node?._zod as { def?: Record<string, unknown> } | undefined)?.def ??
      (node?._def as Record<string, unknown> | undefined)
    const typeName = String(def?.type ?? def?.typeName ?? "string")

    if (typeName === "boolean" || typeName === "ZodBoolean") {
      return { name, label: humanize(name), kind: "boolean", required, hint }
    }
    if (typeName === "number" || typeName === "ZodNumber" || typeName === "int") {
      return { name, label: humanize(name), kind: "number", required, hint }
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
        required,
        hint,
        options: rawValues.map((v) => ({ value: String(v), label: humanize(String(v)) }))
      }
    }
    const isEmail = name.toLowerCase().includes("email") || String(def?.format ?? "") === "email"
    return {
      name,
      label: humanize(name),
      kind: isEmail ? "email" : "text",
      required,
      hint
    }
  })
})

const mergedInitial = computed(() => {
  const base: Record<string, unknown> = {}
  for (const f of fields.value) {
    if (f.kind === "boolean") base[f.name] = false
    else if (f.kind === "select") base[f.name] = f.options?.[0]?.value ?? ""
    else if (f.kind === "number") base[f.name] = 0
    else base[f.name] = ""
  }
  return { ...base, ...props.initialValues }
})

const submittedCount = ref(0)

const handleSubmit = (values: Record<string, unknown>) => {
  submittedCount.value += 1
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
            :model-value="Number(values[field.name] ?? 0)"
            @update:model-value="(val) => setFieldValue(field.name, val)"
          />
          <tact-select
            v-else-if="field.kind === 'select'"
            width="w-full"
            :label="field.label"
            hide-label
            :model-value="String(values[field.name] ?? '')"
            :options="field.options ?? []"
            @update:model-value="(val) => setFieldValue(field.name, val)"
          />
          <tact-input
            v-else
            :type="field.kind === 'email' ? 'email' : 'text'"
            :model-value="String(values[field.name] ?? '')"
            :placeholder="`Enter ${field.label.toLowerCase()}...`"
            @update:model-value="(val) => setFieldValue(field.name, val)"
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
            Reset
          </tact-button>
        </div>
      </div>
    </template>
  </tact-schema-form>
</template>
