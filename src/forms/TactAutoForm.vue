<script setup lang="ts">
import { computed } from "vue"
import TactButton from "../components/ui/TactButton.vue"
import TactCheckboxGroup from "../components/ui/TactCheckboxGroup.vue"
import TactDatePicker from "../components/ui/TactDatePicker.vue"
import TactFormField from "../components/ui/TactFormField.vue"
import TactInput from "../components/ui/TactInput.vue"
import TactNumberField from "../components/ui/TactNumberField.vue"
import TactSelect from "../components/ui/TactSelect.vue"
import TactSwitch from "../components/ui/TactSwitch.vue"
import TactTagsInput from "../components/ui/TactTagsInput.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import { formatMessage } from "../lib/formatMessage"
import translations from "./messages.json"
import TactSchemaForm from "./TactSchemaForm.vue"
import type { ZodLikeSchema } from "./zodSchema"

interface AutoFieldDescriptor {
  name: string
  label: string
  kind:
    "text" | "email" | "password" | "number" | "boolean" | "select" | "date" | "tags" | "choices"
  required: boolean
  /** What an empty optional field gives to the schema, an empty string would not pass it */
  empty: null | undefined
  initial?: unknown
  hint?: string
  /** `raw` is the value of the schema, a literal may be a number */
  options?: { value: string; label: string; raw: unknown }[]
  /** The schema wants a `Date` and not a text like "2026-05-01" */
  isDateObject?: boolean
}
type SchemaNode = Record<string, unknown> | undefined
type SchemaDef = Record<string, unknown> | undefined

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

const { messages } = useAddonConfig("forms", translations)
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

const defOf = (node: SchemaNode) =>
  ((node?._zod as { def?: SchemaDef } | undefined)?.def ?? node?._def) as SchemaDef
/** "string" in Zod 4 and "ZodString" in Zod 3 */
const typeOf = (def: SchemaDef) => {
  const type = typeof def?.type === "string" ? def.type : String(def?.typeName ?? "string")
  return type.replace(/^Zod/, "").toLowerCase()
}

const unwrapField = (raw: unknown) => {
  let current = raw as SchemaNode
  let required = true
  let empty: null | undefined
  let initial: unknown
  let hint: string | undefined

  for (let i = 0; i < 8 && current; i++) {
    const def = defOf(current)
    if (typeof current.description === "string") hint = current.description
    if (typeof def?.description === "string") hint = def.description
    const type = typeOf(def)
    if (type === "optional" || type === "nullable") {
      required = false
      if (type === "nullable") empty = null
    } else if (type === "default") {
      required = false
      // Zod 3 has a function here
      const value = def?.defaultValue
      initial = typeof value === "function" ? value() : value
    }
    const source = def?.in as SchemaNode
    // `transform` comes after the schema of the field and `preprocess` before it
    const next = def?.innerType ?? (typeOf(defOf(source)) === "transform" ? def?.out : source)
    const inner = (next ?? (type === "effects" ? def?.schema : undefined)) as SchemaNode
    if (!inner) break
    current = inner
  }
  return { node: current, settings: { required, empty, initial, hint } }
}

/** The choices of an enum, of a literal or of a union of literals */
const readChoices = (node: SchemaNode): unknown[] | null => {
  const def = defOf(node)
  const type = typeOf(def)
  if (type === "enum" || type === "nativeenum") {
    const entries = def?.entries ?? def?.values ?? {}
    if (Array.isArray(entries)) return entries
    // An `enum` of TypeScript with numbers also has the way back, from the number to the name
    return Object.entries(entries).flatMap(([key, value]) => (isNaN(Number(key)) ? [value] : []))
  }
  if (type === "literal") return (def?.values as unknown[] | undefined) ?? [def?.value]
  if (type !== "union") return null
  const parts = ((def?.options ?? []) as SchemaNode[]).map(readChoices)
  return parts.every((part) => part !== null) ? parts.flat() : null
}
const toOptions = (choices: unknown[]) =>
  choices.map((raw) => ({ value: String(raw), label: humanize(String(raw)), raw }))

/** One control cannot fill these, so an app has to build that part with `TactSchemaForm` */
const NESTED = ["object", "record", "map", "set", "tuple", "file", "function"]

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

  return Object.entries(shape).flatMap(([name, raw]): AutoFieldDescriptor[] => {
    const { node, settings } = unwrapField(raw)
    const def = defOf(node)
    const type = typeOf(def)
    const field = { name, label: humanize(name), ...settings }

    if (type === "boolean") return [{ ...field, kind: "boolean" }]
    if (type === "number" || type === "int") return [{ ...field, kind: "number" }]
    if (type === "date") return [{ ...field, kind: "date", isDateObject: true }]
    if (type === "array") {
      const choices = readChoices((def?.element ?? def?.type) as SchemaNode)
      return choices
        ? [{ ...field, kind: "choices", options: toOptions(choices) }]
        : [{ ...field, kind: "tags" }]
    }
    const choices = readChoices(node)
    if (choices) return [{ ...field, kind: "select", options: toOptions(choices) }]
    if (NESTED.includes(type)) return []
    if (def?.format === "date") return [{ ...field, kind: "date" }]
    if (def?.format === "email" || /email/i.test(name)) return [{ ...field, kind: "email" }]
    return [{ ...field, kind: /password/i.test(name) ? "password" : "text" }]
  })
})

const mergedInitial = computed(() => {
  const base: Record<string, unknown> = {}
  for (const f of fields.value) {
    if (f.initial !== undefined) base[f.name] = f.initial
    else if (f.kind === "boolean") base[f.name] = false
    else if (!f.required) base[f.name] = f.empty
    else if (f.kind === "select") base[f.name] = f.options?.[0]?.raw ?? ""
    else if (f.kind === "number") base[f.name] = 0
    else if (f.kind === "tags" || f.kind === "choices") base[f.name] = []
    else if (f.isDateObject) base[f.name] = undefined
    else base[f.name] = ""
  }
  return { ...base, ...props.initialValues }
})

const optionsOf = ({ required, options = [] }: AutoFieldDescriptor) =>
  required
    ? options
    : [{ value: "", label: formsText.value?.notSelected ?? "Not selected" }, ...options]

const rawOf = (field: AutoFieldDescriptor, value: string) =>
  field.options?.find((option) => option.value === value)?.raw ?? value

const readValue = (field: AutoFieldDescriptor, value: string | number | string[] | null) => {
  if (value === "" || value === null || (Array.isArray(value) && !value.length)) {
    if (!field.required) return field.empty
    return field.isDateObject ? undefined : value
  }
  if (Array.isArray(value)) return value.map((item) => rawOf(field, item))
  if (typeof value === "number") return value
  return field.isDateObject ? new Date(`${value}T00:00`) : rawOf(field, value)
}

const pad = (value: number) => String(value).padStart(2, "0")
const toDateText = (value: unknown) =>
  value instanceof Date
    ? `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
    : String(value ?? "").slice(0, 10)
const toList = (value: unknown) => (Array.isArray(value) ? value.map(String) : [])

type Errors = Partial<Record<string, string>>
/** The error of a list may belong to one of its items, like "tags[0]" */
const isErrorOf = (key: string, name: string) =>
  key === name || key.startsWith(`${name}[`) || key.startsWith(`${name}.`)
const errorOf = (errors: Errors, name: string) =>
  errors[name] ?? Object.entries(errors).find(([key]) => isErrorOf(key, name))?.[1]
/** Errors without a control, so that a form that cannot be sent always says why */
const otherErrors = (errors: Errors) =>
  Object.entries(errors)
    .filter(([key, message]) => message && !fields.value.some(({ name }) => isErrorOf(key, name)))
    .map(([key, message]) => (key ? `${humanize(key)}: ${message}` : message))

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
          :error="errorOf(errors, field.name)"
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
          <tact-date-picker
            v-else-if="field.kind === 'date'"
            :model-value="toDateText(values[field.name])"
            @update:model-value="(val) => setFieldValue(field.name, readValue(field, val))"
          />
          <tact-tags-input
            v-else-if="field.kind === 'tags'"
            add-on-blur
            :model-value="toList(values[field.name])"
            @update:model-value="(val) => setFieldValue(field.name, readValue(field, val))"
          />
          <tact-checkbox-group
            v-else-if="field.kind === 'choices'"
            :options="field.options ?? []"
            :model-value="toList(values[field.name])"
            @update:model-value="(val) => setFieldValue(field.name, readValue(field, val))"
          />
          <tact-input
            v-else
            :type="field.kind"
            :model-value="String(values[field.name] ?? '')"
            :placeholder="
              formatMessage(formsText?.enter ?? 'Enter {field}...', {
                field: field.label.toLowerCase()
              })
            "
            @update:model-value="(val) => setFieldValue(field.name, readValue(field, val))"
          />
        </tact-form-field>

        <ul
          v-if="otherErrors(errors).length"
          role="alert"
          class="text-danger-ink space-y-1 text-sm"
        >
          <li
            v-for="message in otherErrors(errors)"
            :key="message"
          >
            {{ message }}
          </li>
        </ul>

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
