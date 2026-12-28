<script setup lang="ts">
import catalog, { type Entry } from "virtual:pure-catalog"
import type { UiTheme } from "../../../src"
import ComponentPreview from "../components/ComponentPreview.vue"
import { choices, initialValues, isOverlay, isViewportIsolated, slotText } from "../samples"

// Every component of the playground with every option of its props, for the contrast check
const props = defineProps<{ theme: UiTheme; dark: boolean; defaultsOnly?: boolean }>()

const TEXT_PROPS = [
  "confirmText",
  "description",
  "detail",
  "error",
  "hint",
  "keyLabel",
  "label",
  "message",
  "placeholder",
  "searchPlaceholder",
  "statusLabel",
  "subtitle",
  "summary",
  "title",
  "unit"
]
// `(string & Record<never, never>)` stands for custom colours
const isUnion = (type: string) =>
  /^(?:\s*\|?\s*(?:"[^"]+"|undefined|null|\(string & Record<never, never>\)))+$/.test(type)

const entries = catalog.filter(({ name }) => !isOverlay(name) && !isViewportIsolated(name))

const variants = ({ name, props: fields, ...entry }: Entry) => {
  const values = initialValues({ name, props: fields, ...entry })
  if (props.defaultsOnly) return [values]
  const texts = fields.filter((field) => TEXT_PROPS.includes(field.name)).map((field) => field.name)
  return [
    values,
    { ...Object.fromEntries(texts.map((text) => [text, "Example"])), ...values },
    ...fields
      .filter(({ type }) => isUnion(type))
      .flatMap((field) => choices(field).map((choice) => ({ ...values, [field.name]: choice })))
  ]
}
</script>

<template>
  <!-- The addons are loaded later. Without waiting for them a test sees them only now and then. -->
  <suspense>
    <div>
      <section
        v-for="entry in entries"
        :key="entry.name"
        :data-component="entry.name"
      >
        <component-preview
          v-for="(values, index) in variants(entry)"
          :key="index"
          :name="entry.name"
          :values="values"
          :text="slotText[entry.name] ?? 'Example'"
          :theme="theme"
          :dark="dark"
        />
      </section>
    </div>
  </suspense>
</template>
