<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from "vue"
import { DialogDescription, DialogTitle } from "reka-ui"
import { Trash2 } from "@lucide/vue"
import {
  AppKitProvider,
  BaseCollapse,
  BaseConfirmDialog,
  BaseDrawer,
  BaseFilterMenu,
  BaseImagesPanel,
  BaseResourceCard,
  BaseSidebar,
  BaseSidebarNavItem,
  BaseSortingMenu,
  BaseToastContainer,
  type FilterFieldDefinition,
  type FilterValues,
  resolveUiTheme,
  type SortValue,
  UiAlert,
  UiButton,
  UiColorPicker,
  UiDatePicker,
  UiDateRangePicker,
  UiDialog,
  UiDropdown,
  UiInput,
  UiPhoneInput,
  UiPillGroup,
  UiPinInput,
  type UiPreset,
  uiPresets,
  UiScrollBlock,
  UiSearchSelect,
  UiSelect,
  UiStatusBadge,
  UiTabStrip,
  UiTextarea,
  UiTimePicker,
  UiTooltip,
  useToast
} from "../../../src"
import PlaygroundCommandPalette from "../components/PlaygroundCommandPalette.vue"

const CatalogFixture = defineAsyncComponent(() => import("./CatalogFixture.vue"))

const uiPresetNames = Object.keys(uiPresets) as UiPreset[]

// Scenarios for `e2e/interactions.spec.ts`, opened as `/e2e.html?case=<name>`
const params = new URLSearchParams(location.search)
const scenario = params.get("case")
const popup = params.get("popup")
const align = params.get("align") ?? "start"
const scheme = params.get("scheme") === "dark" ? "dark" : "light"
const preset = uiPresetNames.find((name) => name === params.get("preset")) ?? "soft"

const tones = ["primary", "secondary", "neutral", "success", "warning", "danger", "info"] as const
const buttonVariants = ["solid", "soft", "outline", "ghost", "link"] as const
const badgeVariants = ["solid", "soft", "outline", "dot"] as const
const alertVariants = ["solid", "soft", "outline", "accent"] as const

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
const selected = ref("v1")
const text = ref("")
const color = ref("#7251b5")
const date = ref("2026-08-12")
const time = ref("10:30")
const from = ref("2026-08-10")
const to = ref("2026-08-18")
const filters = ref<FilterValues>({})
const sort = ref<SortValue>({ field: "v1", order: "asc" })
const code = ref<(typeof codes)[number] | null>(null)
const scrollBlock = ref<InstanceType<typeof UiScrollBlock> | null>(null)
const events = ref<string[]>([])
const nestedDrawer = ref(false)
const nestedDialog = ref(false)

const liveError = computed(() =>
  text.value && text.value.length < 5 ? "Enter at least 5 characters" : ""
)
const isDrawer = params.get("surface") === "drawer"
const isPopup = (name: string) => popup === null || popup === name
const report = (event: string) => {
  events.value.push(event)
}

const toast = useToast()
onMounted(() => {
  if (scenario !== "toasts") return
  toast.success("Saved", { timeout: 0 })
  toast.warning("Almost full", { timeout: 0 })
  toast.error("Failed", { timeout: 0 })
  toast.info("New version", { timeout: 0 })
})
</script>

<template>
  <app-kit-provider
    :preset="preset"
    :scheme="scheme"
  >
    <main class="bg-background text-fg min-h-screen p-6">
      <output data-testid="events">{{ events.join(",") }}</output>

      <component
        v-bind="
          isDrawer
            ? { title: 'Edit project', 'data-testid': 'dialog' }
            : { maxWidth: 'max-w-lg', testId: 'dialog' }
        "
        :is="isDrawer ? BaseDrawer : UiDialog"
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
          <ui-select
            v-if="isPopup('UiSelect')"
            v-model="selected"
            label="Select"
            :options="options"
          />
          <ui-search-select
            v-if="isPopup('UiSearchSelect')"
            v-model="selected"
            label="Search select"
            :options="options"
          />
          <ui-phone-input
            v-if="isPopup('UiPhoneInput')"
            v-model:code="code"
            v-model:number="text"
            label="Phone"
            :options="codes"
          />
          <ui-dropdown
            v-if="isPopup('UiDropdown')"
            :items="options"
          />
          <ui-color-picker
            v-if="isPopup('UiColorPicker')"
            v-model="color"
          />
          <ui-date-picker
            v-if="isPopup('UiDatePicker')"
            v-model="date"
            label="Date"
          />
          <ui-time-picker
            v-if="isPopup('UiTimePicker')"
            v-model="time"
            label="Time"
          />
          <ui-date-range-picker
            v-if="isPopup('UiDateRangePicker')"
            v-model:from="from"
            v-model:to="to"
          />
          <base-filter-menu
            v-if="isPopup('BaseFilterMenu')"
            v-model="filters"
            :fields="fields"
          />
          <base-sorting-menu
            v-if="isPopup('BaseSortingMenu')"
            v-model="sort"
            :options="options"
          />
          <ui-button
            v-if="isPopup('UiTooltip')"
            :icon="Trash2"
            title="Delete the project"
          />
        </div>
      </component>
      <base-toast-container v-if="scenario === 'toasts'" />

      <div
        v-else-if="scenario === 'filters'"
        class="flex"
        :style="{ justifyContent: align }"
      >
        <base-filter-menu
          v-model="filters"
          :fields="fields"
        />
      </div>

      <div
        v-else-if="scenario === 'fields'"
        class="max-w-xs space-y-6"
      >
        <ui-input
          v-model="text"
          placeholder="Live validation"
          :error="liveError"
        />
        <ui-input
          label="Email"
          error="Required"
        />
        <ui-date-picker
          v-model="date"
          label="Date"
        />
      </div>

      <div
        v-else-if="scenario === 'selects'"
        class="max-w-xs space-y-6"
      >
        <ui-search-select
          v-model="selected"
          label="Country"
          test-id="list"
          :options="options"
          @clear="report('clear')"
        />
        <ui-select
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
        <base-resource-card
          title="Projects"
          to="#opened"
        />
        <base-resource-card
          clickable
          title="Settings"
          description="Members and billing"
          @click="report('card')"
        >
          <template #meta>
            <ui-tooltip content="Not finished yet"><span>Beta</span></ui-tooltip>
          </template>
          <template #footer>
            <ui-button @click="report('button')">Archive</ui-button>
            <ui-input
              v-model="text"
              aria-label="Note"
            />
          </template>
        </base-resource-card>
      </div>

      <div
        v-else-if="scenario === 'page'"
        class="min-h-[200vh]"
      >
        <header class="sticky top-0 flex gap-2">
          <ui-button @click="open = true">Open</ui-button>
          <ui-dropdown :items="options" />
        </header>
        <ui-dialog v-model="open"><dialog-title>Page dialog</dialog-title></ui-dialog>
      </div>

      <catalog-fixture
        v-else-if="scenario === 'catalog'"
        :theme="resolveUiTheme({ preset })"
        :dark="scheme === 'dark'"
      />

      <div
        v-else-if="scenario === 'gallery'"
        class="space-y-4"
      >
        <div
          v-for="variant in buttonVariants"
          :key="variant"
          class="flex flex-wrap gap-2"
        >
          <ui-button
            v-for="tone in tones"
            :key="tone"
            :variant="variant"
            :color="tone"
          >
            {{ tone }}
          </ui-button>
        </div>
        <div
          v-for="variant in badgeVariants"
          :key="variant"
          class="flex flex-wrap gap-2"
        >
          <ui-status-badge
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
          <ui-alert
            v-for="tone in tones"
            :key="tone"
            :variant="variant"
            :color="tone"
            :title="tone"
          >
            Message
          </ui-alert>
        </div>
        <ui-tab-strip
          v-model="selected"
          :options="options.slice(0, 3)"
        />
        <ui-pill-group
          v-model="selected"
          :options="options.slice(0, 3)"
        />
        <ui-input
          label="Email"
          placeholder="name@example.com"
          error="Required"
        />
        <ui-textarea
          label="Note"
          placeholder="Optional"
          error="Too long"
        />
        <ui-select
          label="Team"
          placeholder="Choose a team"
          error="Required"
          :options="options"
        />
        <ui-search-select
          label="Country"
          placeholder="Choose a country"
          error="Required"
          :options="options"
        />
        <ui-pin-input
          error
          model-value="1234"
        />
      </div>

      <base-images-panel
        v-else-if="scenario === 'images'"
        layout="grid"
        selectable
        :items="pictures"
        @select="(item) => report(`select ${item.name}`)"
      />

      <template v-else-if="scenario === 'hidden'">
        <ui-button>Before</ui-button>
        <base-sidebar :open="false">
          <base-sidebar-nav-item :item="{ key: 'a', label: 'Off-screen link' }" />
        </base-sidebar>
        <base-collapse summary="Details">
          <a href="#collapsed">Collapsed link</a>
        </base-collapse>
        <ui-button>After</ui-button>
      </template>

      <template v-else-if="scenario === 'scroll'">
        <ui-button @click="scrollBlock?.scrollToBottom()">Scroll down</ui-button>
        <ui-scroll-block
          ref="scrollBlock"
          height="120px"
        >
          <p
            v-for="line in 60"
            :key="line"
          >
            Line {{ line }}
          </p>
        </ui-scroll-block>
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
          <ui-scroll-block
            class="flex-1"
            orientation="both"
          >
            <div class="size-240" />
          </ui-scroll-block>
        </div>
      </template>

      <base-drawer
        v-else-if="scenario === 'drawer'"
        v-model="open"
        show-back
        title="Project"
      >
        <ui-input label="Name" />
      </base-drawer>

      <template v-else-if="scenario === 'nested'">
        <!-- Declared before the dialog that opens them: the order in the document must not matter -->
        <ui-dialog
          v-model="nestedDialog"
          test-id="nested-dialog"
        >
          <dialog-title>Delete the project?</dialog-title>
        </ui-dialog>
        <base-drawer
          v-model="nestedDrawer"
          title="Project"
          data-testid="drawer"
        >
          <ui-select
            v-model="selected"
            :options="options"
          />
          <ui-button @click="nestedDialog = true">Delete</ui-button>
        </base-drawer>
        <ui-dialog
          v-model="open"
          test-id="dialog"
        >
          <dialog-title>Projects</dialog-title>
          <ui-button @click="nestedDrawer = true">Open project</ui-button>
        </ui-dialog>
      </template>

      <base-confirm-dialog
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
  </app-kit-provider>
</template>
