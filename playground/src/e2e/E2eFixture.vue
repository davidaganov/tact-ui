<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from "vue"
import { DialogDescription, DialogTitle } from "reka-ui"
import { Trash2 } from "@lucide/vue"
import {
  type FilterFieldDefinition,
  type FilterValues,
  resolveUiTheme,
  type SortValue,
  TactAlert,
  TactButton,
  TactCard,
  TactCollapse,
  TactColorPicker,
  TactConfirmDialog,
  TactDatePicker,
  TactDateRangePicker,
  TactDialog,
  TactDrawer,
  TactDropdown,
  TactFilterMenu,
  TactImagesPanel,
  TactInput,
  TactPhoneInput,
  TactPillGroup,
  TactPinInput,
  TactProvider,
  TactResizeHandle,
  TactResourceCard,
  TactScrollBlock,
  TactSearchSelect,
  TactSelect,
  TactSidebar,
  TactSidebarNavItem,
  TactSortingMenu,
  TactStatusBadge,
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
import PlaygroundCommandPalette from "../components/PlaygroundCommandPalette.vue"

const CatalogFixture = defineAsyncComponent(() => import("./CatalogFixture.vue"))

const uiPresetNames = Object.keys(uiPresets) as UiPreset[]

// Scenarios for `e2e/interactions.spec.ts`, opened as `/e2e.html?case=<name>`
const params = new URLSearchParams(location.search)
const scenario = params.get("case")
const popup = params.get("popup")
const align = params.get("align") ?? "start"
const scheme = params.get("scheme") === "dark" ? "dark" : "light"
const accent = params.get("accent") ?? undefined
const preset = uiPresetNames.find((name) => name === params.get("preset")) ?? "soft"

const tones = ["primary", "secondary", "neutral", "success", "warning", "danger", "info"] as const
const buttonVariants = ["solid", "soft", "outline", "ghost", "link"] as const
const badgeVariants = ["solid", "soft", "outline", "dot"] as const
const alertVariants = ["solid", "soft", "outline", "accent"] as const
const tabVariants = ["pill", "segmented", "underline", "subtle"] as const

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
const selected = ref(params.get("selected") ?? "v1")
const text = ref("")
const color = ref("#7251b5")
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
    :preset="preset"
    :scheme="scheme"
    :accent="accent"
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

      <tact-tab-strip
        v-else-if="scenario === 'segmented'"
        v-model="selected"
        variant="segmented"
        :options="options.slice(0, 2)"
      />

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
