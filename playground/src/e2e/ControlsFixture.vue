<script setup lang="ts">
import { type Component, ref } from "vue"
import { Users } from "@lucide/vue"
import {
  TactAutocomplete,
  TactButton,
  TactCarousel,
  TactCheckboxGroup,
  TactColorField,
  TactColorPicker,
  TactColorSlider,
  TactContextMenu,
  TactDateField,
  TactDatePicker,
  TactDateRangePicker,
  TactDropdown,
  TactFormField,
  TactInput,
  TactMenubar,
  TactModal,
  TactMonthPicker,
  TactMonthRangePicker,
  TactMultiSelectPopover,
  TactNavigationMenu,
  TactNumberField,
  TactPhoneInput,
  TactPillGroup,
  TactPinInput,
  TactRadioGroup,
  TactRadioOption,
  TactSearchSelect,
  TactSelect,
  TactTagsInput,
  TactTextarea,
  TactTimePicker,
  type UiDropdownItem
} from "../../../src"

// Scenarios for `e2e/controls.spec.ts`
const props = defineProps<{ scenario: string }>()

const open = ref(true)
const city = ref("")
const query = ref("")
const cities = Array.from({ length: 30 }, (_, index) => `City ${index + 1}`)

const slide = ref(1)
const note = ref("")

const month = ref("2026-05")
const groups = ["Products", "Solutions", "Company"].map((label) => ({
  label,
  links: ["News", "Overview"].map((name) => ({ label: `${label}: ${name}`, href: "#" }))
}))

const choices = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" }
]
const codes = [{ value: "lv", display: "+371 Latvia" }]
/** The label of the field, the control and its props */
const fields: Record<string, [Component, Record<string, unknown>]> = {
  Text: [TactInput, { modelValue: "text" }],
  Notes: [TactTextarea, { modelValue: "text" }],
  Amount: [TactNumberField, { modelValue: 5 }],
  City: [TactSelect, { modelValue: "a", options: choices }],
  Street: [TactSearchSelect, { modelValue: "a", options: choices }],
  Labels: [TactMultiSelectPopover, { modelValue: ["a"], options: choices }],
  Day: [TactDatePicker, { modelValue: "2026-05-01" }],
  Birthday: [TactDateField, { modelValue: "2026-05-01" }],
  Time: [TactTimePicker, { modelValue: "09:30" }],
  Period: [TactDateRangePicker, { from: "2026-05-01", to: "2026-05-09" }],
  Months: [TactMonthRangePicker, { startMonth: 2, endMonth: 4 }],
  Color: [TactColorPicker, { modelValue: "#ff0000" }],
  Paint: [TactColorField, { modelValue: "#ff0000" }],
  Phone: [TactPhoneInput, { options: codes, code: codes[0], number: "12" }],
  Code: [TactPinInput, { modelValue: "12", length: 4 }],
  Words: [TactTagsInput, { modelValue: ["one"] }]
}
const groupFields: typeof fields = {
  Days: [TactCheckboxGroup, { modelValue: ["a"], options: choices }],
  View: [TactPillGroup, { modelValue: "a", options: choices }],
  Tone: [TactColorSlider, { modelValue: "#ff0000" }]
}

const grid = ref(true)
const viewItems = (): UiDropdownItem[] => [
  { value: "grid", label: "Grid", selection: "checkbox", checked: grid.value },
  { value: "ruler", label: "Ruler", checked: false },
  { value: "list", label: "List", selection: "radio", checked: true },
  { value: "delete", label: "Delete" }
]
const selected = ref("")
const handleSelect = (value: string) => {
  if (value === "grid") grid.value = !grid.value
  selected.value = value
}
const nestedItems: UiDropdownItem[] = [
  {
    value: "share",
    label: "Share",
    children: [
      { value: "people", label: "People", type: "label" },
      {
        value: "team",
        label: "Team",
        icon: Users,
        children: [{ value: "design", label: "Design", icon: Users, checked: true }]
      }
    ]
  }
]
</script>

<template>
  <tact-modal
    v-if="props.scenario === 'control-autocomplete'"
    v-model="open"
    title="Address"
  >
    <tact-autocomplete
      v-model="city"
      v-model:query="query"
      label="City"
      :suggestions="cities"
    />
    <tact-button>Find me</tact-button>
  </tact-modal>
  <tact-carousel
    v-else-if="props.scenario === 'control-carousel'"
    v-model="slide"
    label="Tour"
    class="w-80"
    :items="['First', 'Second', 'Third']"
  >
    <template #slide="{ item }">
      <div class="p-2">
        {{ item }} slide
        <tact-input
          v-model="note"
          :label="`Note of ${item}`"
        />
      </div>
    </template>
  </tact-carousel>
  <tact-month-picker
    v-else-if="props.scenario === 'control-month'"
    v-model="month"
    label="Month"
  />
  <div
    v-else-if="props.scenario === 'control-navigation'"
    class="flex justify-end"
  >
    <tact-navigation-menu
      label="Site"
      :groups="groups"
    />
  </div>
  <div
    v-else-if="props.scenario === 'control-fields'"
    class="grid grid-cols-3 gap-4 p-4"
  >
    <tact-form-field
      v-for="([control, values], label) in fields"
      :key="label"
      :label="label"
      error="Wrong"
      :data-field="label"
    >
      <component
        :is="control"
        v-bind="values"
      />
    </tact-form-field>
    <tact-form-field
      v-for="([control, values], label) in groupFields"
      :key="label"
      :label="label"
    >
      <component
        :is="control"
        v-bind="values"
      />
    </tact-form-field>
    <tact-form-field label="Size">
      <tact-radio-group model-value="a">
        <tact-radio-option value="a">Small</tact-radio-option>
      </tact-radio-group>
    </tact-form-field>
  </div>
  <div
    v-else-if="props.scenario === 'control-menus'"
    class="w-80 space-y-6"
  >
    <tact-menubar
      label="Editor"
      :menus="[{ value: 'view', label: 'View', items: viewItems() }]"
      @select="handleSelect"
    />
    <tact-context-menu
      label="Canvas"
      :items="viewItems()"
      @select="handleSelect"
    />
    <tact-dropdown
      aria-label="More"
      :items="nestedItems"
      @select="handleSelect"
    />
    <tact-menubar
      label="Page"
      :menus="[{ value: 'file', label: 'File', items: nestedItems }]"
      @select="handleSelect"
    />
    <output data-testid="selected">{{ selected }}</output>
  </div>
</template>
