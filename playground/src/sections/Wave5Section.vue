<script setup lang="ts">
import { ref } from "vue"
import {
  BaseFilterMenu,
  BaseOptionPickerDialog,
  BasePillSwitcher,
  type DateRangePreset,
  type FilterFieldDefinition,
  type FilterValues,
  type OptionPickerItem,
  UiButton,
  UiCard,
  UiDatePicker,
  UiDateRangePicker,
  UiLocaleButton,
  UiTimePicker,
  useToast
} from "../../../src"

const toast = useToast()

const selectedDate = ref("2026-08-15")
const compactDate = ref("2026-09-01")
const invalidDate = ref("")

const selectedTime = ref("09:30")
const boundedTime = ref("14:15")

const rangeFrom = ref("2026-12-05")
const rangeTo = ref("2026-12-08")

const simplePickerOpen = ref(false)
const detailedPickerOpen = ref(false)
const activeRegion = ref("eu-central")
const activeLocaleCode = ref("en")
const switcherValue = ref("production")
const switcherSelectionMode = ref(false)
const switcherSelectedItems = ref<string[]>(["staging"])

const sampleRegions: OptionPickerItem[] = [
  { value: "us-east", label: "US East", badge: "US", group: "Americas" },
  { value: "eu-central", label: "EU Central", badge: "EU", group: "Europe" },
  { value: "eu-north", label: "EU North", badge: "NO", group: "Europe" },
  { value: "ap-east", label: "Asia Pacific", badge: "AP", group: "Asia" },
  { value: "me-west", label: "Middle East", badge: "ME", group: "Middle East" }
]

const sampleLocales: OptionPickerItem[] = [
  { value: "en", label: "English", group: "Global" },
  { value: "ru", label: "Russian", group: "Europe" },
  { value: "de", label: "German", group: "Europe" },
  { value: "fr", label: "French", group: "Europe" }
]

const rangePresets: DateRangePreset[] = [
  { key: "1d", days: 1, label: "1 day" },
  { key: "3d", days: 3, label: "3 days" },
  { key: "1w", days: 7, label: "1 week" },
  { key: "1m", days: 30, label: "1 month" }
]

const dateFilterValues = ref<FilterValues>({
  createdAfter: ""
})

const dateFilterFields: FilterFieldDefinition[] = [
  {
    key: "createdAfter",
    label: "Created after",
    type: "date",
    min: "2025-01-01",
    max: "2027-12-31"
  }
]

const handleSelectRegion = (item: OptionPickerItem) => {
  activeRegion.value = String(item.value)
  toast.success(`Selected option: ${item.label ?? item.value}`)
}

const handleSelectLocale = (item: OptionPickerItem) => {
  activeLocaleCode.value = String(item.value)
  toast.success(`Selected locale: ${item.label ?? item.value}`)
}
</script>

<template>
  <ui-card class="border-border-200 bg-surface space-y-6 shadow-sm">
    <h2 class="text-h4 text-fg-900">Dates, pickers &amp; switchers</h2>

    <section class="space-y-3">
      <h3 class="text-body-md text-fg-700 font-semibold">Date range</h3>
      <div class="max-w-xl">
        <div class="grid min-w-0 gap-1.5">
          <span class="text-body-sm text-fg-500 truncate font-medium">Start date – End date</span>
          <ui-date-range-picker
            v-model:from="rangeFrom"
            v-model:to="rangeTo"
            min-date="2026-12-04"
            max-date="2027-12-31"
            :presets="rangePresets"
            :locale="activeLocaleCode"
            preset-anchor="start"
            side="bottom"
            align="start"
            trigger-class="h-12 w-full justify-start border border-border-200 bg-surface text-fg hover:bg-surface-50 font-normal tabular-nums sm:max-w-none"
            test-id="playground-date-period"
          />
        </div>
      </div>
    </section>

    <section class="space-y-3">
      <h3 class="text-body-md text-fg-700 font-semibold">Date and time fields</h3>
      <div class="grid gap-4 sm:grid-cols-3">
        <ui-date-picker
          v-model="selectedDate"
          label="Start date"
        />
        <ui-date-picker
          v-model="compactDate"
          label="Compact date"
          size="sm"
          min="2026-01-01"
          max="2026-12-31"
        />
        <ui-date-picker
          v-model="invalidDate"
          label="Required date"
          error="Date is required"
        />
        <ui-time-picker
          v-model="selectedTime"
          label="Time"
        />
        <ui-time-picker
          v-model="boundedTime"
          label="Bounded time"
          size="sm"
          min="08:00"
          max="18:00"
          :minute-step="15"
        />
        <ui-time-picker
          model-value=""
          label="Required time"
          error="Time is required"
        />
      </div>
    </section>

    <section class="space-y-3">
      <h3 class="text-body-md text-fg-700 font-semibold">Date filter</h3>

      <base-filter-menu
        v-model="dateFilterValues"
        button-label="Date Filter"
        :fields="dateFilterFields"
        :default-values="{ createdAfter: '' }"
      />
    </section>

    <section class="space-y-3">
      <h3 class="text-body-md text-fg-700 font-semibold">Option pickers &amp; pill switcher</h3>
      <div class="flex flex-wrap items-center gap-3">
        <ui-locale-button
          :locales="sampleLocales"
          :selected-locale="activeLocaleCode"
          @select="handleSelectLocale"
        />
        <ui-locale-button
          variant="outline"
          :label="activeLocaleCode.toUpperCase()"
          :locales="sampleLocales"
          :selected-locale="activeLocaleCode"
          @select="handleSelectLocale"
        />
        <ui-button
          variant="outline"
          size="sm"
          @click="simplePickerOpen = true"
        >
          Simple picker
        </ui-button>
        <ui-button
          variant="outline"
          size="sm"
          @click="detailedPickerOpen = true"
        >
          Detailed picker
        </ui-button>
      </div>
    </section>

    <div class="flex flex-wrap items-center gap-3">
      <base-pill-switcher
        v-model="switcherValue"
        v-model:selected-items="switcherSelectedItems"
        variant="editor"
        :items="['production', 'staging', 'preview', 'archived']"
        :available-items="['production', 'staging', 'preview']"
        :published-items="['production']"
        :modified-items="['staging']"
        :muted-items="['archived']"
        :selection-mode="switcherSelectionMode"
        locked-item="production"
        can-toggle-item
      />
      <ui-button
        variant="ghost"
        size="xs"
        @click="switcherSelectionMode = !switcherSelectionMode"
      >
        Selection mode: {{ switcherSelectionMode }}
      </ui-button>
    </div>

    <base-option-picker-dialog
      v-model="simplePickerOpen"
      variant="simple"
      title="Select region"
      :items="sampleRegions"
      :selected-value="activeRegion"
      @select="handleSelectRegion"
    />

    <base-option-picker-dialog
      v-model="detailedPickerOpen"
      variant="detailed"
      title="Select region"
      hint="Choose a deployment region from the available groups."
      search-placeholder="Search regions..."
      :items="sampleRegions"
      :excluded-values="['me-west']"
      :selected-value="activeRegion"
      @select="handleSelectRegion"
    />
  </ui-card>
</template>
