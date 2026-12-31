<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from "vue"
import { DialogDescription, DialogTitle } from "reka-ui"
import { Trash2 } from "@lucide/vue"
import {
  type FilterFieldDefinition,
  type FilterValues,
  resolveUiTheme,
  resolveUiThemeChoice,
  type SortValue,
  TactAlert,
  TactAutocomplete,
  TactBreadcrumb,
  TactButton,
  TactCard,
  TactCheckbox,
  TactCollapse,
  TactColorPicker,
  TactConfirmDialog,
  TactDataTable,
  TactDatePicker,
  TactDateRangeField,
  TactDateRangePicker,
  TactDialog,
  TactDrawer,
  TactDropdown,
  TactFilterMenu,
  TactFormField,
  TactImagesPanel,
  TactInput,
  TactMonthRangePicker,
  TactPageHeader,
  TactPhoneInput,
  TactPillGroup,
  TactPinInput,
  TactProvider,
  TactRange,
  TactResourceCard,
  TactScrollBlock,
  TactSearchSelect,
  TactSelect,
  TactSidebar,
  TactSidebarNavItem,
  TactSortingMenu,
  TactStatusBadge,
  TactSwitch,
  TactTableOfContents,
  TactTabs,
  TactTabStrip,
  TactTextarea,
  TactTimePicker,
  TactToastContainer,
  TactTooltip,
  type UiPreset,
  uiPresets,
  useToast
} from "../../../src"
import { en, ru } from "../../../src/locales"
import PlaygroundCommandPalette from "../components/PlaygroundCommandPalette.vue"

const ControlsFixture = defineAsyncComponent(() => import("./ControlsFixture.vue"))
const CatalogFixture = defineAsyncComponent(() => import("./CatalogFixture.vue"))
const AddonsFixture = defineAsyncComponent(() => import("./AddonsFixture.vue"))

const uiPresetNames = Object.keys(uiPresets) as UiPreset[]

// Scenarios for `e2e/interactions.spec.ts`, opened as `/e2e.html?case=<name>`
const params = new URLSearchParams(location.search)
const scenario = params.get("case")
const popup = params.get("popup")
const align = params.get("align") ?? "start"
const scheme = ref<"light" | "dark">(params.get("scheme") === "dark" ? "dark" : "light")
const accent = params.get("accent") ?? undefined
const themeChoiceId = ref<string | undefined>(params.get("theme") ?? undefined)
const preset = computed<UiPreset>(() => {
  const fromTheme = themeChoiceId.value
    ? resolveUiThemeChoice(themeChoiceId.value)?.theme.preset
    : undefined
  return fromTheme ?? uiPresetNames.find((name) => name === params.get("preset")) ?? "soft"
})
const activeThemeEntry = computed(() =>
  themeChoiceId.value ? resolveUiThemeChoice(themeChoiceId.value) : undefined
)
const providerProps = computed(() => {
  const entry = activeThemeEntry.value
  if (entry) {
    return {
      ...entry.theme,
      tokens: entry.tokens,
      scheme: scheme.value,
      ...(accent ? { accent } : {})
    }
  }
  return {
    preset: preset.value,
    scheme: scheme.value,
    ...(accent ? { accent } : {})
  }
})
const resolvedCatalogTheme = computed(() => {
  const entry = activeThemeEntry.value
  return resolveUiTheme(entry ? entry.theme : { preset: preset.value })
})

const tones = ["primary", "secondary", "neutral", "success", "warning", "danger", "info"] as const
const buttonVariants = ["solid", "soft", "outline", "ghost", "link"] as const
const badgeVariants = ["solid", "soft", "outline", "dot"] as const
const alertVariants = ["solid", "soft", "outline", "accent"] as const
const tabVariants = ["pill", "segmented", "outlined", "underline", "subtle"] as const
const pillVariants = ["filter", "editor", "soft"] as const
const triggerVariants = ["subtle", "outline", "ghost"] as const
const switchSizes = ["sm", "md", "lg"] as const
const checked = ref(true)
const unchecked = ref(false)
const multiSelected = ref<string[]>(["v0", "v1"])
const breadcrumbItems = [
  { label: "Home", to: "#home" },
  { label: "Intermediate" },
  { label: "Section", to: "#section" },
  { label: "Current Page" }
]
const tocItems = [
  { id: "toc-heading-1", label: "Overview", depth: 0 },
  { id: "toc-heading-2", label: "Details", depth: 1 }
]

const options = Array.from({ length: 12 }, (_, i) => ({ value: `v${i}`, label: `Option ${i}` }))
const codes = [
  { value: "de", display: "+49 Germany" },
  { value: "fr", display: "+33 France" }
]
const fields: FilterFieldDefinition[] = [
  { key: "team", label: "Team", type: "select", options },
  { key: "query", label: "Query", type: "text" }
]
const picture =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="120"><rect width="180" height="120" fill="#7658ba"/></svg>'
  )
const scrollLayouts = {
  column: "flex flex-col",
  row: "flex",
  grid: "grid grid-rows-[auto_1fr]"
}
const pictures = ["a", "b"].map((name) => ({ name: `${name}.svg`, url: picture }))

const open = ref(scenario !== "page")
const steppedValue = ref(40)
const selected = ref(params.get("selected") ?? "v1")
const selectedValues = ref<string[]>([])
const manyOptions = computed(() =>
  Array.from({ length: 10000 }, (_, index) => ({ label: "Record " + index, value: String(index) }))
)
const text = ref("")
const color = ref("#2563eb")
const date = ref("2026-08-12")
const time = ref("10:30")
const from = ref("2026-08-10")
const to = ref("2026-08-18")
const filters = ref<FilterValues>({})
const sort = ref<SortValue>({ field: "v1", order: "asc" })
const code = ref<(typeof codes)[number] | null>(null)
const scrollBlock = ref<InstanceType<typeof TactScrollBlock> | null>(null)
const events = ref<string[]>([])
const nestedDrawer = ref(false)
const nestedDialog = ref(false)
const panelWidth = ref(200)
let panelStart = 0
const reportLocale = ref<"en" | "ru">("en")
const reportLocaleObj = computed(() => (reportLocale.value === "ru" ? ru : en))
const reportPeriod = ref<{ start: string; end: string }>({ start: "2025-12", end: "2026-02" })
const reportDates = ref<{ start: string; end: string }>({ start: "2026-02-10", end: "2026-01-15" })
const autocompleteValue = ref("")
const autocompleteQuery = ref("")
const mobileDrawerOpen = ref(false)
const mobileDrawerHeight = ref<"half" | "tall">("half")
const virtualTotal = ref(10000)
const virtualHeight = ref("12rem")
const benchCase = ref<string | null>(null)
const benchRows = Array.from({ length: 100 }, (_, i) => ({
  id: String(i),
  name: `Project ${i + 1}`,
  owner: `Owner ${(i % 8) + 1}`,
  status: i % 2 === 0 ? "Active" : "Paused"
}))
const benchColumns = [
  { key: "name", label: "Project" },
  { key: "owner", label: "Owner" },
  { key: "status", label: "Status" }
]
const benchManyOptions = Array.from({ length: 5000 }, (_, i) => ({
  value: String(i),
  label: `Option ${i + 1}`
}))

if (typeof window !== "undefined") {
  ;(
    window as Window & {
      __tactBench?: { setCase: (name: string | null) => void }
      __tactSetTheme?: (id: string, nextScheme: "light" | "dark") => void
    }
  ).__tactBench = {
    setCase: (name: string | null) => {
      benchCase.value = name
    }
  }
  ;(
    window as Window & {
      __tactSetTheme?: (id: string, nextScheme: "light" | "dark") => void
    }
  ).__tactSetTheme = (id: string, nextScheme: "light" | "dark") => {
    themeChoiceId.value = id
    scheme.value = nextScheme
  }
}

const liveError = computed(() =>
  text.value && text.value.length < 5 ? "Enter at least 5 characters" : ""
)
const isDrawer = params.get("surface") === "drawer"
const isPopup = (name: string) => popup === null || popup === name
const report = (event: string) => {
  events.value.push(event)
}
const handleResizeStart = () => {
  panelStart = panelWidth.value
}
const handleResize = (deltaPx: number) => {
  panelWidth.value = panelStart + deltaPx
}

const toast = useToast()
const showTimedToast = () => {
  toast.success("Report exported", { timeout: 900, showProgress: true })
}
onMounted(() => {
  if (scenario !== "toasts") return
  toast.success("Saved", { timeout: 0 })
  toast.warning("Almost full", { timeout: 0 })
  toast.error("Failed", { timeout: 0 })
  toast.info("New version", { timeout: 0 })
})
</script>

<template>
  <tact-provider
    v-bind="providerProps"
    :locale="scenario === 'report-filters' ? reportLocaleObj : undefined"
  >
    <main class="bg-background text-fg min-h-screen p-6">
      <output data-testid="events">{{ events.join(",") }}</output>

      <component
        v-bind="
          isDrawer
            ? { title: 'Edit project', 'data-testid': 'dialog' }
            : { maxWidth: 'max-w-lg', testId: 'dialog' }
        "
        :is="isDrawer ? TactDrawer : TactDialog"
        v-if="scenario === 'dialog' || scenario === 'toasts'"
        v-model="open"
      >
        <template v-if="!isDrawer">
          <dialog-title>Edit project</dialog-title>
          <dialog-description>All fields are optional</dialog-description>
        </template>
        <div
          v-if="scenario === 'dialog'"
          class="space-y-3 pt-4"
          data-testid="fields"
        >
          <tact-select
            v-if="isPopup('TactSelect')"
            v-model="selected"
            label="Select"
            :options="options"
          />
          <tact-search-select
            v-if="isPopup('TactSearchSelect')"
            v-model="selected"
            label="Search select"
            :options="options"
          />
          <tact-phone-input
            v-if="isPopup('TactPhoneInput')"
            v-model:code="code"
            v-model:number="text"
            label="Phone"
            :options="codes"
          />
          <tact-dropdown
            v-if="isPopup('TactDropdown')"
            :items="options"
          />
          <tact-color-picker
            v-if="isPopup('TactColorPicker')"
            v-model="color"
          />
          <tact-date-picker
            v-if="isPopup('TactDatePicker')"
            v-model="date"
            label="Date"
          />
          <tact-time-picker
            v-if="isPopup('TactTimePicker')"
            v-model="time"
            label="Time"
          />
          <tact-date-range-picker
            v-if="isPopup('TactDateRangePicker')"
            v-model:from="from"
            v-model:to="to"
          />
          <tact-filter-menu
            v-if="isPopup('TactFilterMenu')"
            v-model="filters"
            :fields="fields"
          />
          <tact-sorting-menu
            v-if="isPopup('TactSortingMenu')"
            v-model="sort"
            :options="options"
          />
          <tact-button
            v-if="isPopup('TactTooltip')"
            :icon="Trash2"
            title="Delete the project"
          />
        </div>
      </component>
      <tact-toast-container v-if="scenario === 'toasts'" />

      <div
        v-else-if="scenario === 'filters'"
        class="flex"
        :style="{ justifyContent: align }"
      >
        <tact-filter-menu
          v-model="filters"
          :fields="fields"
        />
      </div>

      <div
        v-else-if="scenario === 'fields'"
        class="max-w-xs space-y-6"
      >
        <tact-input
          v-model="text"
          placeholder="Live validation"
          :error="liveError"
        />
        <tact-input
          label="Email"
          error="Required"
        />
        <tact-date-picker
          v-model="date"
          label="Date"
        />
      </div>

      <div
        v-else-if="scenario === 'selects'"
        class="max-w-xs space-y-6"
      >
        <tact-search-select
          v-model="selected"
          label="Country"
          test-id="list"
          :options="options"
          @clear="report('clear')"
        />
        <tact-select
          v-model="selected"
          searchable
          label="Team"
          :options="options"
        />
      </div>

      <div
        v-else-if="scenario === 'cards'"
        class="max-w-sm space-y-4"
      >
        <tact-resource-card
          title="Projects"
          to="#opened"
        />
        <tact-resource-card
          clickable
          title="Settings"
          description="Members and billing"
          @click="report('card')"
        >
          <template #meta>
            <tact-tooltip content="Not finished yet"><span>Beta</span></tact-tooltip>
          </template>
          <template #footer>
            <tact-button @click="report('button')">Archive</tact-button>
            <tact-input
              v-model="text"
              aria-label="Note"
            />
          </template>
        </tact-resource-card>
      </div>

      <div
        v-else-if="scenario === 'page'"
        class="min-h-[200vh]"
      >
        <header class="sticky top-0 flex gap-2">
          <tact-button @click="open = true">Open</tact-button>
          <tact-dropdown :items="options" />
        </header>
        <tact-dialog v-model="open"><dialog-title>Page dialog</dialog-title></tact-dialog>
      </div>

      <tact-range
        v-else-if="scenario === 'stepped-range'"
        v-model="steppedValue"
        label="Progress"
        mode="single"
        :min="0"
        :max="100"
        :step="20"
      />

      <tact-tab-strip
        v-else-if="scenario === 'segmented'"
        v-model="selected"
        variant="segmented"
        :options="options.slice(0, 2)"
      />

      <tact-page-header
        v-else-if="scenario === 'page-header'"
        title="Project settings"
        subtitle="Everything about the people who work on this project and what they pay"
        :tabs="options"
        :active-tab="selected"
        @select-tab="selected = $event"
      >
        <template #actions><tact-button>Invite</tact-button></template>
      </tact-page-header>

      <controls-fixture
        v-else-if="scenario?.startsWith('control-')"
        :scenario="scenario"
      />

      <tact-form-field
        v-else-if="scenario === 'help'"
        label="Email"
        tooltip="Only for invoices"
      >
        <tact-input v-model="text" />
      </tact-form-field>

      <div
        v-else-if="scenario === 'tabs'"
        class="space-y-4"
      >
        <tact-tab-strip
          v-for="variant in tabVariants"
          :key="variant"
          v-model="selected"
          :aria-label="variant"
          :variant="variant"
          :options="options"
        />
        <tact-tab-strip
          v-model="selected"
          full-width
          aria-label="full width"
          :options="options"
        />
        <div class="flex">
          <tact-tabs
            v-model="selected"
            label="tabs in a row"
            :options="options"
          />
        </div>
      </div>

      <div
        v-else-if="scenario === 'resize'"
        class="flex h-40"
      >
        <div
          class="bg-surface-200 shrink-0"
          data-testid="panel"
          :style="{ width: `${panelWidth}px` }"
        />
        <tact-resize-handle
          orientation="vertical"
          @resize-start="handleResizeStart"
          @resize="handleResize"
          @resize-end="report('end')"
        />
      </div>

      <div
        v-else-if="scenario === 'gradients'"
        class="grid grid-cols-2 gap-4"
      >
        <tact-card
          v-for="tone in tones"
          :key="tone"
          variant="gradient"
          :color="tone"
        >
          {{ tone }}
        </tact-card>
      </div>

      <addons-fixture
        v-else-if="scenario?.startsWith('addon-')"
        :scenario="scenario"
      />

      <catalog-fixture
        v-else-if="scenario === 'catalog' || scenario === 'catalog-width'"
        :theme="resolvedCatalogTheme"
        :dark="scheme === 'dark'"
        :defaults-only="scenario === 'catalog-width'"
      />

      <div
        v-else-if="scenario === 'states'"
        class="space-y-6"
      >
        <div class="flex flex-wrap items-center gap-3">
          <tact-breadcrumb
            variant="card"
            aria-label="Card breadcrumb"
            :items="breadcrumbItems"
          />
          <tact-breadcrumb
            variant="plain"
            aria-label="Plain breadcrumb"
            highlight-current
            :items="breadcrumbItems"
          />
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <tact-command-palette-trigger
            v-for="variant in triggerVariants"
            :key="variant"
            :variant="variant"
            size="md"
            placeholder="Search..."
            title="Search"
            mobile-label="Search"
          />
        </div>

        <div
          v-for="variant in tabVariants"
          :key="variant"
          class="flex flex-wrap items-center gap-3"
        >
          <tact-tab-strip
            v-model="selected"
            :variant="variant"
            size="md"
            :options="options.slice(0, 3)"
          />
        </div>

        <div
          v-for="variant in pillVariants"
          :key="variant"
          class="flex flex-wrap items-center gap-3"
        >
          <tact-pill-group
            v-model:selected-values="multiSelected"
            :variant="variant"
            :options="options.slice(0, 4)"
            :muted-values="['v2']"
            :disabled-values="['v3']"
          />
        </div>

        <div class="flex flex-wrap items-center gap-4">
          <tact-switch
            v-for="sz in switchSizes"
            :key="sz"
            v-model="checked"
            :size="sz"
            :label="`Switch ${sz} on`"
          />
          <tact-switch
            v-model="unchecked"
            label="Switch off"
          />
          <tact-switch
            v-model="checked"
            disabled
            label="Switch disabled"
          />
          <tact-checkbox
            v-model="checked"
            label="Checkbox on"
          />
          <tact-checkbox
            v-model="unchecked"
            label="Checkbox off"
          />
          <tact-checkbox
            v-model="checked"
            disabled
            label="Checkbox disabled"
          />
        </div>

        <div class="flex flex-wrap gap-2">
          <tact-button
            v-for="variant in buttonVariants"
            :key="`disabled-${variant}`"
            :variant="variant"
            disabled
          >
            Disabled {{ variant }}
          </tact-button>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <h2 id="toc-heading-1">Overview</h2>
            <h3 id="toc-heading-2">Details</h3>
          </div>
          <tact-table-of-contents
            :items="tocItems"
            label="On this page"
            :ui="{ link: 'text-fg-500', active: 'text-fg font-semibold' }"
          />
        </div>
      </div>

      <div
        v-else-if="scenario === 'gallery'"
        class="space-y-4"
      >
        <div
          v-for="variant in buttonVariants"
          :key="variant"
          class="flex flex-wrap gap-2"
        >
          <tact-button
            v-for="tone in tones"
            :key="tone"
            :variant="variant"
            :color="tone"
          >
            {{ tone }}
          </tact-button>
        </div>
        <div
          v-for="variant in badgeVariants"
          :key="variant"
          class="flex flex-wrap gap-2"
        >
          <tact-status-badge
            v-for="tone in tones"
            :key="tone"
            :variant="variant"
            :color="tone"
            :label="tone"
          />
        </div>
        <div
          v-for="variant in alertVariants"
          :key="variant"
          class="grid grid-cols-4 gap-2"
        >
          <tact-alert
            v-for="tone in tones"
            :key="tone"
            :variant="variant"
            :color="tone"
            :title="tone"
          >
            Message
          </tact-alert>
        </div>
        <tact-tab-strip
          v-model="selected"
          :options="options.slice(0, 3)"
        />
        <tact-pill-group
          v-model="selected"
          :options="options.slice(0, 3)"
        />
        <tact-input
          label="Email"
          placeholder="name@example.com"
          error="Required"
        />
        <tact-textarea
          label="Note"
          placeholder="Optional"
          error="Too long"
        />
        <tact-select
          label="Team"
          placeholder="Choose a team"
          error="Required"
          :options="options"
        />
        <tact-search-select
          label="Country"
          placeholder="Choose a country"
          error="Required"
          :options="options"
        />
        <tact-pin-input
          error
          model-value="1234"
        />
      </div>

      <tact-images-panel
        v-else-if="scenario === 'images'"
        layout="grid"
        selectable
        :items="pictures"
        @select="(item) => report(`select ${item.name}`)"
      />

      <template v-else-if="scenario === 'hidden'">
        <tact-button>Before</tact-button>
        <tact-sidebar :open="false">
          <tact-sidebar-nav-item :item="{ key: 'a', label: 'Off-screen link' }" />
        </tact-sidebar>
        <tact-collapse summary="Details">
          <a href="#collapsed">Collapsed link</a>
        </tact-collapse>
        <tact-button>After</tact-button>
      </template>

      <template v-else-if="scenario === 'scroll'">
        <tact-button @click="scrollBlock?.scrollToBottom()">Scroll down</tact-button>
        <tact-scroll-block
          ref="scrollBlock"
          height="120px"
        >
          <p
            v-for="line in 60"
            :key="line"
          >
            Line {{ line }}
          </p>
        </tact-scroll-block>
      </template>

      <template v-else-if="scenario === 'scroll-layouts'">
        <div
          v-for="(layout, name) in scrollLayouts"
          :key="name"
          :data-testid="name"
          class="h-40 w-60"
          :class="layout"
        >
          <p>Title</p>
          <tact-scroll-block
            class="flex-1"
            orientation="both"
          >
            <div class="size-240" />
          </tact-scroll-block>
        </div>
      </template>

      <tact-drawer
        v-else-if="scenario === 'drawer'"
        v-model="open"
        show-back
        title="Project"
      >
        <tact-input label="Name" />
      </tact-drawer>

      <div
        v-else-if="scenario === 'virtual-scroll'"
        class="space-y-3"
      >
        <div class="flex gap-2">
          <tact-button @click="virtualTotal = virtualTotal === 10000 ? 12 : 10000">
            Toggle filter
          </tact-button>
          <tact-button @click="virtualHeight = virtualHeight === '12rem' ? '24rem' : '12rem'">
            Toggle height
          </tact-button>
        </div>
        <tact-scroll-block
          :height="virtualHeight"
          :virtual-count="virtualTotal"
        >
          <template #row="{ index }">
            <p class="text-sm text-fg">Record {{ index + 1 }}</p>
          </template>
        </tact-scroll-block>
      </div>
      <div
        v-else-if="scenario === 'report-filters'"
        class="max-w-lg space-y-4"
      >
        <div class="flex gap-2">
          <tact-button @click="reportLocale = reportLocale === 'en' ? 'ru' : 'en'">
            Switch locale
          </tact-button>
          <tact-button @click="reportPeriod = { start: '2025-12', end: '' }">
            Partial range
          </tact-button>
        </div>
        <tact-month-range-picker v-model:period="reportPeriod" />
        <output data-testid="report-period">
          {{ reportPeriod.start }}..{{ reportPeriod.end }}
        </output>
        <tact-date-range-field
          v-model="reportDates"
          label="Report dates"
          start-label="From"
          end-label="To"
          order-error="Start date must be before end date"
        />
      </div>
      <div
        v-else-if="scenario === 'autocomplete'"
        class="max-w-sm space-y-3"
      >
        <tact-autocomplete
          v-model="autocompleteValue"
          v-model:query="autocompleteQuery"
          label="City"
          :suggestions="['Berlin', 'Madrid', 'Tokyo']"
        />
        <output data-testid="autocomplete-value">{{ autocompleteValue }}</output>
      </div>
      <div
        v-else-if="scenario === 'mobile-drawer'"
        class="space-y-3"
      >
        <div class="flex gap-2">
          <tact-button
            @click="
              () => {
                mobileDrawerHeight = 'half'
                mobileDrawerOpen = true
              }
            "
          >
            Open half
          </tact-button>
          <tact-button
            @click="
              () => {
                mobileDrawerHeight = 'tall'
                mobileDrawerOpen = true
              }
            "
          >
            Open tall
          </tact-button>
        </div>
        <tact-drawer
          v-model="mobileDrawerOpen"
          title="Mobile details"
          :mobile-height="mobileDrawerHeight"
          data-testid="mobile-drawer"
        >
          <div class="space-y-3">
            <tact-input label="Quick note" />
            <p
              v-for="row in 40"
              :key="row"
              class="text-sm text-fg"
            >
              Drawer line {{ row }}
            </p>
          </div>
          <template #footer>
            <tact-button @click="mobileDrawerOpen = false">Done</tact-button>
          </template>
        </tact-drawer>
      </div>
      <div
        v-else-if="scenario === 'toast-focus'"
        class="space-y-3"
      >
        <tact-button @click="showTimedToast">Show toast</tact-button>
        <tact-toast-container />
      </div>
      <div
        v-else-if="scenario === 'bench'"
        data-testid="bench-root"
      >
        <div
          v-if="benchCase === 'buttons-100'"
          class="flex flex-wrap gap-1"
        >
          <tact-button
            v-for="i in 100"
            :key="i"
            size="sm"
          >
            Action {{ i }}
          </tact-button>
        </div>
        <div
          v-else-if="benchCase === 'inputs-50'"
          class="grid grid-cols-2 gap-2"
        >
          <tact-input
            v-for="i in 50"
            :key="i"
            :label="`Field ${i}`"
            placeholder="Value"
          />
        </div>
        <div
          v-else-if="benchCase === 'selects-30'"
          class="grid grid-cols-3 gap-2"
        >
          <tact-select
            v-for="i in 30"
            :key="i"
            :label="`Select ${i}`"
            :options="options"
          />
        </div>
        <tact-data-table
          v-else-if="benchCase === 'datatable-100'"
          :rows="benchRows"
          :columns="benchColumns"
        />
        <tact-scroll-block
          v-else-if="benchCase === 'virtual-scroll-5000'"
          height="16rem"
          :virtual-count="5000"
        >
          <template #row="{ index }">
            <p class="text-fg text-sm">Row {{ index + 1 }}</p>
          </template>
        </tact-scroll-block>
        <tact-search-select
          v-else-if="benchCase === 'search-select-5000'"
          label="Records"
          :options="benchManyOptions"
        />
      </div>
      <template v-else-if="scenario === 'many-options'">
        <tact-search-select
          v-model:selected-values="selectedValues"
          label="Records"
          :options="manyOptions"
        />
        <output data-testid="selected-values">{{ selectedValues.join(",") }}</output>
      </template>
      <template v-else-if="scenario === 'critical'">
        <tact-drawer
          v-model="open"
          title="Project"
        >
          <tact-button @click="nestedDialog = true">Delete</tact-button>
        </tact-drawer>
        <tact-confirm-dialog
          v-model="nestedDialog"
          critical
          title="Delete the project?"
          subtitle="This cannot be undone."
          cancel-text="Cancel"
        />
      </template>

      <template v-else-if="scenario === 'nested'">
        <!-- Declared before the dialog that opens them: the order in the document must not matter -->
        <tact-dialog
          v-model="nestedDialog"
          test-id="nested-dialog"
        >
          <dialog-title>Delete the project?</dialog-title>
        </tact-dialog>
        <tact-drawer
          v-model="nestedDrawer"
          title="Project"
          data-testid="drawer"
        >
          <tact-select
            v-model="selected"
            :options="options"
          />
          <tact-button @click="nestedDialog = true">Delete</tact-button>
        </tact-drawer>
        <tact-dialog
          v-model="open"
          test-id="dialog"
        >
          <dialog-title>Projects</dialog-title>
          <tact-button @click="nestedDrawer = true">Open project</tact-button>
        </tact-dialog>
      </template>

      <tact-confirm-dialog
        v-else-if="scenario === 'confirm'"
        v-model="open"
        title="Delete the project?"
        subtitle="This cannot be undone"
      />

      <playground-command-palette
        v-else-if="scenario === 'palette'"
        v-model:open="open"
      />
    </main>
  </tact-provider>
</template>
