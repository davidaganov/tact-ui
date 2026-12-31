<script setup lang="ts">
import mapWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"
import catalog from "virtual:pure-catalog"
import { type Component, computed, defineAsyncComponent, onUnmounted, ref, watch } from "vue"
import { DialogRoot, DialogTitle } from "reka-ui"
import { Repeat, RotateCcw } from "@lucide/vue"
import * as kit from "../../../src"
import * as chartsKit from "../../../src/charts"
import * as codeKit from "../../../src/code"
import * as datesAdvKit from "../../../src/dates-adv"
import * as editorKit from "../../../src/editor"
import * as formsKit from "../../../src/forms"
import * as kanbanKit from "../../../src/kanban"
import * as mapsKit from "../../../src/maps"
import * as motionKit from "../../../src/motion"
import * as tableKit from "../../../src/table"
import {
  TactAvatar,
  TactButton,
  TactCard,
  TactCheckboxGroup,
  TactFormField,
  TactHotspot,
  TactInput,
  TactListItem,
  TactNumberField,
  TactProvider,
  TactRadioGroup,
  TactRadioOption,
  TactScrollBlock,
  TactSelect,
  TactSidebarNavItem,
  TactStatusBadge,
  TactTable,
  TactTableBody,
  TactTableCell,
  TactTableHead,
  TactTableHeader,
  TactTableRow,
  TactTagsInput,
  TactToastContainer,
  type UiTheme,
  useToast
} from "../../../src"
import { usePlaygroundI18n } from "../i18n"
import { examples, isAnimated, isOverlay, normalizeSelection } from "../samples"
import PlaygroundCommandPalette from "./PlaygroundCommandPalette.vue"

const props = withDefaults(
  defineProps<{
    name: string
    values?: Record<string, unknown>
    text?: string
    theme: UiTheme
    dark: boolean
    inline?: boolean
    primary?: boolean
    thumbnail?: boolean
    framed?: boolean
    fullBleed?: boolean
  }>(),
  {
    values: () => ({}),
    text: "",
    inline: false,
    framed: false,
    fullBleed: false
  }
)

const { t, kitLocale, lang } = usePlaygroundI18n()
const toast = useToast()
const open = ref(Boolean(props.thumbnail))
const localModel = ref<Record<string, unknown>>({})
const scrollProgressBlockRef = ref<InstanceType<typeof TactScrollBlock> | null>(null)
const scrollProgressViewport = computed<HTMLElement | null>(
  () => scrollProgressBlockRef.value?.contentElement() ?? null
)
const replayKey = ref(0)
const looping = ref(false)
let loopTimer: ReturnType<typeof setInterval> | null = null

const stopLoop = () => {
  if (loopTimer) {
    clearInterval(loopTimer)
    loopTimer = null
  }
  looping.value = false
}

const handleReplay = () => {
  replayKey.value += 1
}

const handleToggleLoop = () => {
  if (looping.value) {
    stopLoop()
    return
  }
  looping.value = true
  replayKey.value += 1
  loopTimer = setInterval(() => {
    replayKey.value += 1
  }, 1800)
}

onUnmounted(stopLoop)

watch(
  () => props.name,
  () => {
    localModel.value = {}
    open.value = Boolean(props.thumbnail)
    replayKey.value = 0
    stopLoop()
  }
)

const isWidePreview = computed(() =>
  [
    "TactKanbanBoard",
    "TactScheduler",
    "TactDataGrid",
    "TactCodeDiff",
    "TactMap",
    "TactRichEditor",
    "TactFlowCanvas",
    "TactFlowMinimap",
    "TactFlowPalette",
    "TactPdfViewer",
    "TactGanttChart",
    "TactVideoPlayer",
    "TactImageCropper",
    "TactModelViewer"
  ].includes(props.name)
)

const isFullWidthDemo = computed(
  () =>
    props.fullBleed ||
    [
      "TactAccordion",
      "TactAreaChart",
      "TactAspectRatio",
      "TactAutocomplete",
      "TactAutoForm",
      "TactBarChart",
      "TactCarousel",
      "TactCodeBlock",
      "TactCodeDiff",
      "TactColorArea",
      "TactColorSlider",
      "TactContextMenu",
      "TactDataGrid",
      "TactDataTableSkeleton",
      "TactDonutChart",
      "TactFieldArray",
      "TactFormWizard",
      "TactFunnelChart",
      "TactGaugeChart",
      "TactHeatmapChart",
      "TactKanbanBoard",
      "TactLineChart",
      "TactMap",
      "TactMotionCard",
      "TactMotionDrawerStack",
      "TactMotionExpandCard",
      "TactMotionMarquee",
      "TactMotionPresence",
      "TactMotionReorder",
      "TactMotionScrollProgress",
      "TactMotionScrollReveal",
      "TactMotionTabs",
      "TactMotionTextReveal",
      "TactRadarChart",
      "TactRichEditor",
      "TactScheduler",
      "TactSchemaForm",
      "TactSparkline",
      "TactStaggerList",
      "TactTerminalBlock",
      "TactRange",
      "TactSliderArea",
      "TactListbox",
      "TactEditable",
      "TactTree",
      "TactSplitter",
      "TactSearchSelect",
      "TactForm",
      "TactFormField",
      "TactTagsInput",
      "TactNumberField",
      "TactProgressBar",
      "TactScrollBlock",
      "TactInput",
      "TactPhoneInput",
      "TactMobileTabBar",
      "TactTopNav",
      "TactListGroup",
      "TactListItem",
      "TactPageHeader",
      "TactSectionHeader",
      "TactDetailHeader",
      "TactStatGroup",
      "TactImageCropper",
      "TactVideoPlayer",
      "TactAudioWaveform",
      "TactPdfViewer",
      "TactQrScanner",
      "TactGanttChart",
      "TactModelViewer",
      "TactConfetti",
      "TactUploadDropzone"
    ].includes(props.name)
)

const TactDiagram = defineAsyncComponent(() => import("../../../src/diagrams/TactDiagram.vue"))
const TourDemo = defineAsyncComponent(() => import("./TourDemo.vue"))
const FlowDemo = defineAsyncComponent(() => import("./FlowDemo.vue"))
const MarkdownDemo = defineAsyncComponent(() => import("./MarkdownDemo.vue"))
const MediaDemo = defineAsyncComponent(() => import("./MediaDemo.vue"))
const PdfDemo = defineAsyncComponent(() => import("./PdfDemo.vue"))
const QrDemo = defineAsyncComponent(() => import("./QrDemo.vue"))
const GanttDemo = defineAsyncComponent(() => import("./GanttDemo.vue"))
const ModelViewerDemo = defineAsyncComponent(() => import("./ModelViewerDemo.vue"))
const ConfettiDemo = defineAsyncComponent(() => import("./ConfettiDemo.vue"))
const component = computed(
  () =>
    (kit[props.name as keyof typeof kit] ??
      chartsKit[props.name as keyof typeof chartsKit] ??
      codeKit[props.name as keyof typeof codeKit] ??
      editorKit[props.name as keyof typeof editorKit] ??
      tableKit[props.name as keyof typeof tableKit] ??
      formsKit[props.name as keyof typeof formsKit] ??
      kanbanKit[props.name as keyof typeof kanbanKit] ??
      mapsKit[props.name as keyof typeof mapsKit] ??
      motionKit[props.name as keyof typeof motionKit] ??
      datesAdvKit[props.name as keyof typeof datesAdvKit]) as Component
)
const entry = computed(() => catalog.find((item) => item.name === props.name))

const serverErrors = ref<Record<string, string>>({})
const validateSeats = (value: unknown) => (value ? undefined : "Enter a quantity")
const saveForm = (values: Record<string, unknown>) => {
  if (Number(values.seats) > 10) {
    serverErrors.value = { seats: "Only 10 seats are available." }
    return
  }
  serverErrors.value = {}
  toast.success("Settings saved")
}
const resetForm = () => {
  serverErrors.value = {}
}
const bindings = computed(() => {
  const data: Record<string, unknown> = {
    ...examples[props.name],
    ...props.values,
    ...localModel.value
  }
  if (props.name === "TactHotspot") delete data.triggerKind
  for (const field of entry.value?.props ?? []) {
    const key = field.name
    if (!entry.value?.events.includes(`update:${key}`) && key !== "activeKey") continue
    data["onUpdate:" + key] = (value: unknown) => {
      localModel.value = { ...localModel.value, [key]: value }
    }
  }
  if (props.name === "TactContextMenu" || props.name === "TactToolbar")
    data.onSelect = (value: string) => toast.success("Selected " + value)
  if (props.name === "TactButton")
    data["onUpdate:pressed"] = (pressed: boolean) => {
      localModel.value = { pressed }
    }
  if (props.name === "TactPillGroup")
    data["onUpdate:selectedValues"] = (selectedValues: string[]) => {
      localModel.value = { selectedValues }
    }
  if (props.name === "TactDropdown") {
    data.onSelect = (value: string) => {
      const items = localModel.value.items ?? examples.TactDropdown.items
      if (!Array.isArray(items)) return
      const selected = items.find((item) => item.value === value)
      if (!selected) return
      localModel.value = {
        // With `open`, otherwise every choice closes the menu
        ...localModel.value,
        items: items.map((item) => ({
          ...item,
          checked:
            selected.selection === "radio" && item.selection === "radio"
              ? item.value === value
              : item.value === value
                ? !item.checked
                : item.checked
        }))
      }
    }
  }
  if (props.name === "TactEditable")
    data.save = (value: string) => {
      if (!value.trim()) throw new Error("Enter a project name")
    }
  if (props.name === "TactForm") {
    data.errors = serverErrors.value
    data.onSubmit = saveForm
    data.onReset = resetForm
  }
  if (props.name === "TactSchemaForm") {
    data.serverErrors = serverErrors.value
    data.onSubmit = (values: Record<string, unknown>) => {
      if (String(values.email ?? "").includes("taken")) {
        serverErrors.value = { email: "This email is already registered." }
        return
      }
      serverErrors.value = {}
      toast.success("Schema form submitted")
    }
    data.onReset = resetForm
  }
  if (props.name === "TactAutoForm") {
    data.onSubmit = () => toast.success("AutoForm validated & submitted")
  }
  if (props.name === "TactFormWizard") {
    data.onSubmit = () => toast.success("Wizard completed")
  }
  if (props.name === "TactFieldArray") {
    data.defaultItem = () => ({ title: "New line item", qty: 1, price: 100 })
  }
  if (props.name === "TactKanbanBoard") {
    data.onCardClick = (card: { title: string }) => toast.info("Opened " + card.title)
    data.onAddCard = (column: { title: string }, card?: { title: string }) => {
      if (card) toast.success(`Added "${card.title}" to ${column.title}`)
    }
    data.onUpdateCard = (card: { title: string }) => toast.success(`Updated "${card.title}"`)
    data.onDeleteCard = () => toast.info("Card deleted")
  }
  if (props.name === "TactMap") {
    data.workerUrl ||= mapWorkerUrl
    data.onMarkerClick = (marker: { title: string }) => toast.info(marker.title)
  }
  if (props.name === "TactScheduler") {
    data.onEventClick = (event: { title: string }) => toast.info(event.title)
    data.onCreateEvent = (event: { title: string }) => toast.success(`Added "${event.title}"`)
    data.onUpdateEvent = (event: { title: string }) => toast.success(`Updated "${event.title}"`)
    data.onDeleteEvent = () => toast.info("Event deleted")
    data.onEventResize = (payload: { event: { title: string }; durationHours: number }) =>
      toast.success(`Resized "${payload.event.title}" to ${payload.durationHours}h`)
    data.onEventMove = (payload: { event: { title: string }; date: string }) =>
      toast.success(`Moved ${payload.event.title} to ${payload.date}`)
  }
  if (props.name === "TactUploadDropzone") {
    data.onAdd = () =>
      toast.info(lang.value === "ru" ? "Выбор файлов открыт" : "File picker triggered")
    data.onDrop = (event: DragEvent) => {
      const count = event.dataTransfer?.files.length ?? 0
      toast.success(
        lang.value === "ru"
          ? `Перетащено файлов: ${count}`
          : `Dropped ${count} file${count === 1 ? "" : "s"}`
      )
    }
  }
  if (isOverlay(props.name)) {
    data.modelValue = open.value
    data["onUpdate:modelValue"] = (value: boolean) => {
      open.value = value
    }
  }
  return normalizeSelection(props.name, data)
})

const handleOpen = () => {
  open.value = true
}

const handleNotify = () => {
  toast.success("Project saved")
}
watch(
  () => [props.thumbnail, props.name] as const,
  ([thumbnail, name], _, onCleanup) => {
    if (thumbnail && name === "TactToastContainer") {
      const id = toast.success("Project saved", { timeout: 0 })
      onCleanup(() => toast.close(id))
    }
  },
  { immediate: true, flush: "post" }
)
</script>

<template>
  <tact-provider
    v-bind="props.theme"
    :locale="kitLocale"
    :scheme="props.dark ? 'dark' : 'light'"
  >
    <div
      :class="
        props.inline
          ? 'flex w-full min-w-0 items-center justify-center'
          : props.fullBleed
            ? 'ui-background bg-background text-fg flex min-h-screen w-full'
            : props.framed
              ? 'ui-background bg-background text-fg relative grid min-h-screen w-full items-center p-4 sm:p-6'
              : isWidePreview
                ? 'ui-background bg-background text-fg relative flex min-h-64 w-full min-w-0 flex-col items-center justify-center rounded-lg p-4'
                : 'ui-background bg-background text-fg relative flex min-h-64 w-full min-w-0 flex-col items-center justify-center rounded-lg p-6 sm:p-8'
      "
    >
      <div
        v-if="!props.inline && isAnimated(props.name)"
        class="absolute top-3 right-3 z-10 flex items-center gap-1.5"
      >
        <tact-button
          size="xs"
          color="neutral"
          variant="outline"
          :prepend-icon="RotateCcw"
          @click="handleReplay"
        >
          {{ t.components.replay }}
        </tact-button>
        <tact-button
          size="xs"
          :color="looping ? 'primary' : 'neutral'"
          :variant="looping ? 'soft' : 'outline'"
          :prepend-icon="Repeat"
          :aria-pressed="looping"
          @click="handleToggleLoop"
        >
          {{ looping ? t.components.stopLoop : t.components.loop }}
        </tact-button>
      </div>

      <div
        :data-figma-preview="props.name"
        class="min-w-0"
        :class="
          props.fullBleed
            ? 'flex w-full flex-col'
            : props.inline || isWidePreview
              ? 'w-full'
              : 'mx-auto w-full max-w-xl'
        "
      >
        <div
          v-if="isOverlay(props.name)"
          class="text-center"
        >
          <tact-button @click="handleOpen">Open preview</tact-button>
        </div>

        <tact-diagram
          v-if="props.name === 'TactDiagram'"
          source=""
          v-bind="bindings"
        />
        <tour-demo
          v-else-if="props.name === 'TactTour'"
          :options="bindings"
        />
        <div
          v-else-if="props.name === 'TactHotspot'"
          class="relative grid place-items-center"
        >
          <tact-hotspot
            :key="String(props.values?.triggerKind)"
            label="Theme settings"
            v-bind="bindings"
          >
            <template
              v-if="props.values?.triggerKind === 'Text' || props.values?.triggerKind === 'Button'"
              #trigger="{ disabled }"
            >
              <button
                v-if="props.values?.triggerKind === 'Text'"
                type="button"
                :disabled="disabled"
                class="cursor-pointer text-sm text-fg underline decoration-dotted underline-offset-4 focus-visible:outline-primary disabled:opacity-50"
              >
                {{ lang === "ru" ? "Подсказка на тексте" : "Hint on text" }}
              </button>
              <tact-button
                v-else
                variant="outline"
                size="sm"
                :disabled="disabled"
              >
                {{ lang === "ru" ? "Показать подсказку" : "Show hint" }}
              </tact-button>
            </template>
          </tact-hotspot>
        </div>
        <flow-demo
          v-else-if="props.name.startsWith('TactFlow')"
          :name="props.name"
          :options="bindings"
        />
        <media-demo
          v-else-if="
            ['TactImageCropper', 'TactVideoPlayer', 'TactAudioWaveform'].includes(props.name)
          "
          :name="props.name"
          :options="bindings"
        />
        <pdf-demo
          v-else-if="props.name === 'TactPdfViewer'"
          :options="bindings"
        />
        <qr-demo
          v-else-if="props.name === 'TactQrCode' || props.name === 'TactQrScanner'"
          :name="props.name"
          :options="bindings"
        />
        <gantt-demo
          v-else-if="props.name === 'TactGanttChart'"
          :options="bindings"
        />
        <model-viewer-demo
          v-else-if="props.name === 'TactModelViewer'"
          :options="bindings"
        />
        <confetti-demo
          v-else-if="props.name === 'TactConfetti'"
          :options="bindings"
        />
        <markdown-demo
          v-else-if="
            ['TactMarkdown', 'TactMarkdownNavigation', 'TactStreamingMarkdown'].includes(props.name)
          "
          :primary="!!props.primary"
          :standalone="props.name === 'TactMarkdownNavigation'"
          :options="props.primary ? bindings : { ...bindings, headingPrefix: undefined }"
          :streaming="props.name === 'TactStreamingMarkdown'"
          :source="String(bindings.source ?? '')"
        />
        <div
          v-else-if="props.name === 'TactCommandPalette'"
          class="flex justify-center"
        >
          <tact-button @click="handleOpen">Search components</tact-button>
          <playground-command-palette
            v-model:open="open"
            :enabled="false"
          />
        </div>

        <div
          v-else-if="props.name === 'TactToastContainer'"
          class="flex justify-center"
        >
          <tact-button @click="handleNotify">Show toast</tact-button>
          <tact-toast-container v-bind="bindings" />
        </div>

        <div
          v-else-if="props.name === 'TactVisuallyHidden'"
          class="flex items-center justify-center gap-2"
        >
          <tact-button size="sm">
            Details
            <component
              :is="component"
              v-bind="bindings"
            >
              for the current project
            </component>
          </tact-button>
        </div>

        <dialog-root
          v-else-if="props.name === 'TactDrawerHeader'"
          open
          :modal="false"
        >
          <component
            v-bind="bindings"
            :is="component"
          />
        </dialog-root>

        <div
          v-else-if="props.name === 'TactDrawerActions'"
          class="ui-panel bg-surface mx-auto flex h-48 w-full max-w-md flex-col justify-end gap-4 overflow-y-auto rounded-(--ui-card-radius) p-(--ui-card-padding)"
        >
          <div class="space-y-1">
            <p class="text-fg text-sm font-semibold">
              {{ lang === "ru" ? "Настройки проекта" : "Project settings" }}
            </p>
            <p class="text-fg-500 text-xs">
              {{
                lang === "ru"
                  ? "Подвал боковой панели с действиями."
                  : "Drawer footer container for primary and secondary actions."
              }}
            </p>
          </div>
          <component
            :is="component"
            v-bind="bindings"
          >
            <div class="flex items-center justify-end gap-2">
              <tact-button
                size="sm"
                variant="outline"
                color="neutral"
              >
                {{ lang === "ru" ? "Отмена" : "Cancel" }}
              </tact-button>
              <tact-button size="sm">
                {{ props.text || (lang === "ru" ? "Продолжить" : "Continue") }}
              </tact-button>
            </div>
          </component>
        </div>

        <tact-card
          v-else-if="props.name === 'TactSkeletonLine'"
          class="mx-auto w-full max-w-sm space-y-3"
        >
          <div class="flex items-center gap-3">
            <component
              :is="component"
              class="size-10 shrink-0 rounded-full"
            />
            <div class="min-w-0 flex-1 space-y-2">
              <component
                :is="component"
                v-bind="bindings"
                class="h-3.5 w-2/3"
              />
              <component
                :is="component"
                class="h-3 w-1/2"
              />
            </div>
          </div>
          <component
            :is="component"
            class="h-3 w-full"
          />
          <component
            :is="component"
            class="h-3 w-4/5"
          />
        </tact-card>

        <div
          v-else-if="props.name === 'TactRadioGroup' || props.name === 'TactRadioOption'"
          class="flex justify-center"
        >
          <tact-radio-group v-bind="props.name === 'TactRadioGroup' ? bindings : {}">
            <tact-radio-option
              value="design"
              v-bind="props.name === 'TactRadioOption' ? bindings : {}"
            >
              Design
            </tact-radio-option>
            <tact-radio-option value="dev">Engineering</tact-radio-option>
          </tact-radio-group>
        </div>

        <tact-scroll-block
          v-else-if="props.name === 'TactMotionScrollProgress'"
          ref="scrollProgressBlockRef"
          class="ui-panel relative h-64 w-full overflow-hidden rounded-(--ui-card-radius)"
          type="hover"
        >
          <component
            :is="component"
            v-bind="bindings"
            :container="scrollProgressViewport"
            position="inline"
          />
          <div class="space-y-4 p-4">
            <h4 class="text-fg text-sm font-semibold">Scroll this panel to drive progress</h4>
            <p
              v-for="section in 6"
              :key="section"
              class="text-fg-500 text-xs leading-relaxed"
            >
              Section {{ section }} — TactMotionScrollProgress tracks scroll position through
              motion-v useScroll and smooths scaleX with a spring physics curve, using your active
              theme tone tokens automatically.
            </p>
          </div>
        </tact-scroll-block>

        <tact-table
          v-else-if="props.name.startsWith('TactTable')"
          v-bind="props.name === 'TactTable' ? bindings : {}"
          class="min-w-0"
        >
          <tact-table-header v-bind="props.name === 'TactTableHeader' ? bindings : {}">
            <tact-table-row v-bind="props.name === 'TactTableRow' ? bindings : {}">
              <tact-table-head v-bind="props.name === 'TactTableHead' ? bindings : {}">
                Project
              </tact-table-head>
              <tact-table-head v-bind="props.name === 'TactTableHead' ? bindings : {}">
                Status
              </tact-table-head>
            </tact-table-row>
          </tact-table-header>
          <tact-table-body v-bind="props.name === 'TactTableBody' ? bindings : {}">
            <tact-table-row v-bind="props.name === 'TactTableRow' ? bindings : {}">
              <tact-table-cell v-bind="props.name === 'TactTableCell' ? bindings : {}">
                TactUI
              </tact-table-cell>
              <tact-table-cell v-bind="props.name === 'TactTableCell' ? bindings : {}">
                Active
              </tact-table-cell>
            </tact-table-row>
          </tact-table-body>
        </tact-table>

        <div
          v-else
          class="flex min-w-0 max-w-full"
          :class="props.fullBleed ? 'flex-1' : isFullWidthDemo ? 'w-full' : 'justify-center'"
        >
          <component
            :is="component"
            :key="isAnimated(props.name) ? replayKey : undefined"
            v-bind="bindings"
            :class="isFullWidthDemo ? 'w-full min-w-0' : undefined"
          >
            <template
              v-if="props.name === 'TactDataGrid'"
              #expanded="{ row }"
            >
              <div class="text-fg-600 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>
                  <strong class="text-fg font-medium">Notes:</strong>
                  {{ (row as { notes?: string }).notes ?? "No notes recorded." }}
                </span>
                <tact-status-badge
                  size="xxs"
                  color="primary"
                  variant="soft"
                  :label="String((row as { department?: string }).department ?? 'Team')"
                />
              </div>
            </template>
            <template
              v-if="props.name === 'TactDataGrid'"
              #bulk-actions="{ selected, clear }"
            >
              <tact-button
                size="xs"
                variant="outline"
                color="neutral"
                @click="
                  () => {
                    toast.success(`Processed ${selected.length} rows`)
                    clear()
                  }
                "
              >
                Archive
              </tact-button>
            </template>
            <template
              v-if="props.name === 'TactFormWizard'"
              #step="{ step, values: wizValues, errors: wizErrors, setFieldValue }"
            >
              <div
                v-if="step.id === 'workspace'"
                key="workspace"
                class="grid gap-3 sm:grid-cols-2"
              >
                <tact-form-field
                  label="Workspace"
                  required
                  :error="wizErrors.workspace"
                >
                  <tact-input
                    size="sm"
                    :model-value="String(wizValues.workspace ?? '')"
                    placeholder="TactUI Studio"
                    @update:model-value="(val) => setFieldValue('workspace', val)"
                  />
                </tact-form-field>
                <tact-form-field
                  label="Work email"
                  required
                  :error="wizErrors.email"
                >
                  <tact-input
                    size="sm"
                    type="email"
                    :model-value="String(wizValues.email ?? '')"
                    placeholder="team@tact-ui.dev"
                    @update:model-value="(val) => setFieldValue('email', val)"
                  />
                </tact-form-field>
              </div>
              <div
                v-else-if="step.id === 'plan'"
                key="plan"
                class="grid gap-3 sm:grid-cols-2"
              >
                <tact-form-field
                  label="Seats"
                  required
                  :error="wizErrors.seats"
                >
                  <tact-number-field
                    size="sm"
                    :model-value="typeof wizValues.seats === 'number' ? wizValues.seats : null"
                    :min="1"
                    :max="100"
                    @update:model-value="(val) => setFieldValue('seats', val)"
                  />
                </tact-form-field>
                <tact-form-field
                  label="Plan"
                  required
                  :error="wizErrors.plan"
                >
                  <tact-select
                    size="sm"
                    width="w-full"
                    label="Plan"
                    hide-label
                    :model-value="String(wizValues.plan ?? '')"
                    placeholder="Select plan"
                    :options="[
                      { value: 'starter', label: 'Starter' },
                      { value: 'studio', label: 'Studio' },
                      { value: 'enterprise', label: 'Enterprise' }
                    ]"
                    @update:model-value="(val) => setFieldValue('plan', val)"
                  />
                </tact-form-field>
              </div>
              <div
                v-else
                key="review"
                class="bg-surface-50 border-border-200 space-y-1.5 rounded-(--ui-radius-md) border p-3 text-xs"
              >
                <p class="text-fg font-semibold">Review summary</p>
                <p class="text-fg-600">
                  Workspace:
                  <strong class="text-fg">{{ wizValues.workspace }}</strong>
                  ({{ wizValues.email }})
                </p>
                <p class="text-fg-600">
                  Plan:
                  <strong class="text-fg">{{ wizValues.plan }}</strong>
                  · {{ wizValues.seats }} seats
                </p>
              </div>
            </template>
            <template
              v-if="props.name === 'TactFieldArray'"
              #item="{ item, update }"
            >
              <div class="grid gap-2 sm:grid-cols-[1fr_88px_104px]">
                <tact-input
                  size="sm"
                  placeholder="Line description"
                  :model-value="String((item as { title?: string }).title ?? '')"
                  @update:model-value="(val) => update({ title: val })"
                />
                <tact-number-field
                  size="sm"
                  aria-label="Quantity"
                  :min="1"
                  :model-value="Number((item as { qty?: number }).qty ?? 1)"
                  @update:model-value="(val) => update({ qty: val })"
                />
                <tact-number-field
                  size="sm"
                  aria-label="Unit price"
                  :min="0"
                  :step="10"
                  :model-value="Number((item as { price?: number }).price ?? 0)"
                  @update:model-value="(val) => update({ price: val })"
                />
              </div>
            </template>
            <template
              v-if="props.name === 'TactScrollBlock'"
              #row="{ index }"
            >
              <p class="px-3 text-sm text-fg">Record {{ index + 1 }}</p>
            </template>
            <template
              v-if="props.name === 'TactSplitter'"
              #first
            >
              <div class="p-4 font-medium">Projects</div>
            </template>
            <template
              v-if="props.name === 'TactSplitter'"
              #second
            >
              <div class="p-4">
                <p class="font-medium">Project details</p>
                <p class="mt-2 text-fg-500">Drag the divider or focus it and use the arrow keys.</p>
              </div>
            </template>
            <template
              v-if="props.name === 'TactPopover' || props.name === 'TactMultiSelectPopover'"
              #trigger
            >
              <tact-button>
                {{ props.name === "TactPopover" ? "Open popover" : "Choose teams" }}
              </tact-button>
            </template>
            <template
              v-if="props.name === 'TactAppShell'"
              #header
            >
              <span class="text-body-sm text-fg-900 font-semibold">Tact Studio</span>
              <tact-button size="xs">New project</tact-button>
            </template>
            <template
              v-else-if="props.name === 'TactSidebar'"
              #header
            >
              <span class="text-body-sm text-fg-900 font-semibold">Tact Studio</span>
            </template>
            <template
              v-if="props.name === 'TactAppShell'"
              #navigation
            >
              <tact-button
                size="sm"
                variant="soft"
                class="justify-start"
              >
                Overview
              </tact-button>
              <tact-button
                size="sm"
                variant="ghost"
                color="neutral"
                class="justify-start"
              >
                Projects
              </tact-button>
              <tact-button
                size="sm"
                variant="ghost"
                color="neutral"
                class="justify-start"
              >
                Settings
              </tact-button>
            </template>
            <template
              v-if="props.name === 'TactPageHeader'"
              #actions
            >
              <tact-button size="sm">New project</tact-button>
            </template>
            <template
              v-if="props.name === 'TactResourceCard'"
              #footer
            >
              <div class="flex items-center justify-between pt-2">
                <tact-status-badge
                  size="xs"
                  color="success"
                  variant="dot"
                  label="Active"
                />
                <span class="text-fg-500 text-xs">12 components</span>
              </div>
            </template>
            <template
              v-if="props.name === 'TactAppShell'"
              #default
            >
              <div class="space-y-3">
                <tact-card>
                  <p class="text-body-md text-fg-900 font-semibold">Workspace overview</p>
                  <p class="text-fg-500 mt-1 text-xs">
                    Responsive container-aware shell with header, sidebar, and main content.
                  </p>
                </tact-card>
              </div>
            </template>
            <template
              v-else-if="props.name === 'TactSidebar'"
              #default
            >
              <tact-sidebar-nav-item
                :item="{ key: 'overview', label: 'Overview' }"
                active
              />
              <tact-sidebar-nav-item :item="{ key: 'projects', label: 'Projects' }" />
              <tact-sidebar-nav-item :item="{ key: 'settings', label: 'Settings' }" />
            </template>
            <template
              v-else-if="props.name === 'TactTransition' || props.name === 'TactReveal'"
              #default
            >
              <tact-card class="px-6 py-4 text-center">
                <p class="text-body-md text-fg-900 font-semibold">{{ props.text || "Welcome" }}</p>
                <p class="text-fg-500 mt-0.5 text-xs">Animated with theme motion tokens</p>
              </tact-card>
            </template>
            <template
              v-else-if="props.name === 'TactDialog'"
              #default
            >
              <dialog-title>Project settings</dialog-title>
              <tact-button
                class="mt-4"
                @click="open = false"
              >
                Close
              </tact-button>
            </template>
            <template
              v-else-if="props.name === 'TactListGroup'"
              #default
            >
              <tact-list-item
                title="Design System"
                description="1,240 messages · 2m ago"
                interactive
                chevron
              >
                <template #leading>
                  <tact-avatar
                    compact
                    action-mode="none"
                    size-class="size-8"
                  >
                    <template #fallback>DS</template>
                  </tact-avatar>
                </template>
              </tact-list-item>
              <tact-list-item
                title="Mobile Release"
                description="Ready for QA"
                interactive
                chevron
              >
                <template #leading>
                  <tact-avatar
                    compact
                    action-mode="none"
                    size-class="size-8"
                  >
                    <template #fallback>MR</template>
                  </tact-avatar>
                </template>
                <template #trailing>
                  <tact-status-badge
                    size="xs"
                    color="success"
                    variant="soft"
                    label="New"
                  />
                </template>
              </tact-list-item>
            </template>
            <template
              v-else-if="props.name === 'TactListItem'"
              #leading
            >
              <tact-avatar
                compact
                action-mode="none"
                size-class="size-8"
              >
                <template #fallback>DS</template>
              </tact-avatar>
            </template>
            <template
              v-else-if="props.name === 'TactContextMenu'"
              #default
            >
              <div
                class="rounded-(--ui-card-radius) border border-dashed border-border-300 bg-surface p-6 text-center text-sm text-fg"
              >
                {{ props.text }}
              </div>
            </template>
            <template
              v-else-if="props.name === 'TactForm'"
              #default
            >
              <div class="grid gap-4">
                <tact-form-field
                  label="Seats"
                  name="seats"
                  hint="Try more than 10 seats to see a server error."
                  required
                  :validate="validateSeats"
                >
                  <tact-number-field :min="0" />
                </tact-form-field>
                <tact-form-field
                  label="Labels"
                  name="tags"
                >
                  <tact-tags-input placeholder="Add a label" />
                </tact-form-field>
                <tact-form-field name="teams">
                  <tact-checkbox-group
                    label="Teams"
                    select-all-label="All teams"
                    :options="[
                      { value: 'design', label: 'Design' },
                      { value: 'dev', label: 'Engineering' }
                    ]"
                  />
                </tact-form-field>
                <div class="flex gap-2">
                  <tact-button type="submit">Save</tact-button>
                  <tact-button
                    type="reset"
                    variant="outline"
                  >
                    Reset
                  </tact-button>
                </div>
              </div>
            </template>
            <template
              v-else-if="props.name === 'TactSchemaForm'"
              #default="{ values: formValues, errors: formErrors, setFieldValue }"
            >
              <div class="space-y-3">
                <tact-form-field
                  label="Workspace name"
                  name="name"
                  required
                  :error="formErrors.name"
                >
                  <tact-input
                    :model-value="String(formValues.name ?? '')"
                    placeholder="TactUI Studio"
                    @update:model-value="(val) => setFieldValue('name', val)"
                  />
                </tact-form-field>
                <tact-form-field
                  label="Work email"
                  name="email"
                  hint="Include 'taken' to test server error mapping"
                  required
                  :error="formErrors.email"
                >
                  <tact-input
                    type="email"
                    :model-value="String(formValues.email ?? '')"
                    placeholder="team@tact-ui.dev"
                    @update:model-value="(val) => setFieldValue('email', val)"
                  />
                </tact-form-field>
                <tact-form-field
                  label="Seats"
                  name="seats"
                  required
                  :error="formErrors.seats"
                >
                  <tact-number-field
                    :model-value="Number(formValues.seats ?? 1)"
                    :min="1"
                    :max="50"
                    @update:model-value="(val) => setFieldValue('seats', val)"
                  />
                </tact-form-field>
                <div class="flex flex-wrap gap-2">
                  <tact-button type="submit">Validate &amp; Save</tact-button>
                  <tact-button
                    type="reset"
                    variant="outline"
                  >
                    Reset
                  </tact-button>
                </div>
              </div>
            </template>
            <template
              v-else-if="props.name === 'TactMotionPresence'"
              #default
            >
              <tact-card class="p-4">
                <p class="text-fg text-sm font-semibold">Motion synced with --ui-dur</p>
                <p class="text-fg-500 mt-1 text-xs">
                  Respects prefers-reduced-motion automatically via MotionConfig.
                </p>
              </tact-card>
            </template>
            <template
              v-else-if="props.name === 'TactMotionCard'"
              #default
            >
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <p class="text-fg text-sm font-semibold">3D tilt &amp; cursor spotlight</p>
                  <tact-status-badge
                    size="xxs"
                    color="primary"
                    variant="soft"
                    label="Interactive"
                  />
                </div>
                <p class="text-fg-500 text-xs leading-relaxed">
                  Move your cursor across the card or press it to feel the spring tilt and primary
                  ambient glow.
                </p>
              </div>
            </template>
            <template
              v-else-if="props.name === 'TactMotionScrollReveal'"
              #default
            >
              <tact-card class="p-4">
                <p class="text-fg text-sm font-semibold">Viewport scroll reveal</p>
                <p class="text-fg-500 mt-1 text-xs">
                  Animates cleanly via whileInView using TactUI motion presets and duration tokens.
                </p>
              </tact-card>
            </template>
            <template
              v-else-if="props.name === 'TactStaggerList'"
              #default="{ item }"
            >
              <div
                class="border-border-200 bg-surface flex items-center justify-between gap-3 rounded-(--ui-radius-md) border px-3.5 py-2.5"
              >
                <span class="text-fg text-sm font-medium">
                  {{ (item as { title: string }).title }}
                </span>
                <tact-status-badge
                  size="xxs"
                  color="primary"
                  variant="soft"
                  :label="(item as { meta: string }).meta"
                />
              </div>
            </template>
            <template
              v-else-if="props.name === 'TactFormField'"
              #default
            >
              <tact-input placeholder="TactUI" />
            </template>
            <template
              v-else-if="props.name === 'TactFormSection'"
              #default
            >
              <tact-input label="Name" />
            </template>
            <template
              v-else-if="['TactTooltip', 'TactProvider'].includes(props.name)"
              #default
            >
              <tact-button>Continue</tact-button>
            </template>
            <template
              v-else-if="props.name === 'TactCarousel'"
              #slide="{ item }"
            >
              <div
                class="bg-surface-100 flex h-36 flex-col items-center justify-center gap-1 rounded-md p-4 text-center"
              >
                <span class="text-fg text-sm font-semibold">
                  {{ (item as { title: string }).title }}
                </span>
                <span class="text-fg-500 text-xs">
                  {{ (item as { caption: string }).caption }}
                </span>
              </div>
            </template>
            <template
              v-else-if="props.name === 'TactAspectRatio'"
              #default
            >
              <div
                class="bg-primary-100 text-primary-500 flex size-full items-center justify-center text-sm font-semibold"
              >
                16 : 9 Media Frame
              </div>
            </template>
            <template
              v-else-if="props.name === 'TactScrollBlock'"
              #default
            >
              <p
                v-for="(line, index) in props.text.split(' · ').filter(Boolean)"
                :key="index"
                class="flex h-8 items-center px-3 text-sm"
              >
                {{ line }}
              </p>
            </template>
            <template
              v-else-if="props.text"
              #default
            >
              {{ props.text }}
            </template>
          </component>
        </div>
      </div>
    </div>
  </tact-provider>
</template>
