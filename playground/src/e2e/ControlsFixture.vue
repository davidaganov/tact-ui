<script setup lang="ts">
import { ref } from "vue"
import {
  TactAutocomplete,
  TactButton,
  TactCarousel,
  TactContextMenu,
  TactInput,
  TactMenubar,
  TactModal,
  TactMonthPicker,
  TactNavigationMenu,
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

const grid = ref(true)
const viewItems = (): UiDropdownItem[] => [
  { value: "grid", label: "Grid", selection: "checkbox", checked: grid.value },
  { value: "ruler", label: "Ruler", checked: false },
  { value: "list", label: "List", selection: "radio", checked: true },
  { value: "delete", label: "Delete" }
]
const handleSelect = (value: string) => {
  if (value === "grid") grid.value = !grid.value
}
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
  </div>
</template>
