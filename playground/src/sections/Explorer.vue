<script setup lang="ts">
import type { Entry } from "virtual:pure-catalog"
import { computed, ref, watch } from "vue"
import {
  Check,
  ChevronRight,
  Columns2,
  Copy,
  ExternalLink,
  FileCode2,
  FileText,
  Maximize2,
  Minimize2,
  Monitor,
  RotateCcw,
  Smartphone,
  Tablet
} from "@lucide/vue"
import {
  resolveUiTheme,
  TactAlert,
  TactButton,
  TactCard,
  TactDrawer,
  TactIcon,
  TactInput,
  TactScrollBlock,
  TactSelect,
  TactStatusBadge,
  TactSwitch,
  TactTable,
  TactTableBody,
  TactTableCell,
  TactTableHead,
  TactTableHeader,
  TactTableRow,
  TactTextarea,
  type UiPreset,
  uiPresets,
  type UiTheme,
  useToast
} from "../../../src"
import { COMPONENT_DOCS_META, formatComponentMarkdown } from "../componentMeta"
import CodeBlock, { type CodeBlockTab } from "../components/CodeBlock.vue"
import ComponentPreview from "../components/ComponentPreview.vue"
import PreviewFrame from "../components/PreviewFrame.vue"
import VariantShowcase from "../components/VariantShowcase.vue"
import { diagramSamples } from "../diagramSamples"
import { usePlaygroundI18n } from "../i18n"
import { RELATED_SUBCOMPONENTS } from "../navigation"
import { optionsFor } from "../options"
import { choices, examples, initialValues, isViewportIsolated, slotText, snippet } from "../samples"
import {
  extractSourceDependencies,
  findComponentSourcePath,
  loadSourceFile,
  type SourceDependency
} from "../sourceExplorer"
import { openInStackBlitz } from "../stackblitz"

const props = defineProps<{ entry: Entry; theme: UiTheme; dark: boolean }>()
const emit = defineEmits<{ navigate: [id: string] }>()
const { t } = usePlaygroundI18n()
const toast = useToast()

const description = computed(
  () => (t.value.componentDescriptions as Record<string, string>)[props.entry.name] ?? ""
)
const relatedSubcomponents = computed(() => RELATED_SUBCOMPONENTS[props.entry.name] ?? [])

const initial = initialValues(props.entry)
const controls = props.entry.props.filter(
  (f) =>
    ![
      "class",
      "id",
      "testId",
      "ui",
      "modelValue",
      "as",
      "asChild",
      "to",
      "href",
      "open",
      "src"
    ].includes(f.name) &&
    !f.name.endsWith("Class") &&
    (f.type === "boolean" || choices(f).length > 1 || f.type === "string" || f.type === "number")
)

const edits = ref<Record<string, string | number | boolean>>({})
const text = ref(slotText[props.entry.name] ?? "")
const values = computed(() => ({ ...initial, ...edits.value }))
const widths = [
  { label: "Desktop", icon: Monitor, width: "100%" },
  { label: "Tablet", icon: Tablet, width: "768px" },
  { label: "Mobile", icon: Smartphone, width: "375px" }
]
const width = ref(props.entry.name === "TactMobileTabBar" ? "375px" : "100%")
const compare = ref(false)
const preset = ref<UiPreset>(props.theme.preset === "minimal" ? "soft" : "minimal")
const expanded = ref(false)
const importCopied = ref(false)
const markdownCopied = ref(false)
const sandboxToolbar = ref<HTMLElement>()
const docsMeta = computed(() => COMPONENT_DOCS_META[props.entry.name])

const bindings = computed(() => ({
  ...Object.fromEntries(
    props.entry.props
      .filter((field) => field.required && field.type === "string")
      .map((field) => [field.name, String(initial[field.name] ?? "")])
  ),
  ...edits.value
}))

const importLine = computed(
  () => `import { ${props.entry.name} } from "${props.entry.pkg ?? "tact-ui"}"`
)

const templateCode = computed(() =>
  snippet(
    props.entry.name,
    { ...examples[props.entry.name], ...bindings.value },
    text.value,
    false,
    props.entry.pkg
  )
)

const fullSfcCode = computed(() =>
  snippet(
    props.entry.name,
    { ...examples[props.entry.name], ...bindings.value },
    text.value,
    true,
    props.entry.pkg
  )
)

const activeCodeTab = ref("template")
const sourcePath = ref<string | null>(null)
const sourceCode = ref("")
const sourceDeps = ref<SourceDependency[]>([])
const hasConfigDep = computed(() => sourceDeps.value.some((dep) => dep.isConfig))

const depDrawerOpen = ref(false)
const depHistory = ref<string[]>([])
const depCode = ref("")
const depNested = ref<SourceDependency[]>([])
const activeDepPath = computed(() => depHistory.value[depHistory.value.length - 1] ?? "")

const openDependency = async (path: string, push = true) => {
  if (push) depHistory.value = [...depHistory.value, path]
  depCode.value = await loadSourceFile(path)
  depNested.value = extractSourceDependencies(path, depCode.value)
  depDrawerOpen.value = true
}

const handleDepBack = async () => {
  if (depHistory.value.length <= 1) {
    depDrawerOpen.value = false
    return
  }
  depHistory.value = depHistory.value.slice(0, -1)
  const prev = activeDepPath.value
  if (prev) await openDependency(prev, false)
}

watch(depDrawerOpen, (isOpen) => {
  if (!isOpen) depHistory.value = []
})

watch(
  () => props.entry.name,
  async (name) => {
    const path = findComponentSourcePath(name)
    sourcePath.value = path
    if (!path) {
      sourceCode.value = ""
      sourceDeps.value = []
      return
    }
    const code = await loadSourceFile(path)
    sourceCode.value = code
    sourceDeps.value = extractSourceDependencies(path, code)
  },
  { immediate: true }
)

const codeTabs = computed<CodeBlockTab[]>(() => [
  { value: "template", label: t.value.components.template, code: templateCode.value },
  { value: "sfc", label: t.value.components.fullSfc, code: fullSfcCode.value },
  ...(sourceCode.value
    ? [{ value: "source", label: t.value.components.source, code: sourceCode.value }]
    : [])
])

const uiPartsCode = computed(() => {
  if (!props.entry.parts.length) return ""
  const entries = props.entry.parts.map((p) => `    ${p}: ""`).join(",\n")
  return `<${props.entry.name}\n  :ui="{\n${entries}\n  }"\n/>`
})

const panels = computed(() =>
  compare.value ? [props.theme, resolveUiTheme({ preset: preset.value })] : [props.theme]
)

const useIframe = computed(() => width.value !== "100%" || isViewportIsolated(props.entry.name))

const handleCopyImport = async () => {
  try {
    await navigator.clipboard.writeText(importLine.value)
    importCopied.value = true
    toast.success(t.value.components.copied)
    setTimeout(() => {
      importCopied.value = false
    }, 1500)
  } catch {
    importCopied.value = false
  }
}

const handleOpenStackBlitz = () => {
  openInStackBlitz({
    title: `TactUI · ${props.entry.name}`,
    description: description.value || `${props.entry.name} live example`,
    appCode: fullSfcCode.value,
    component: props.entry.name,
    theme: props.theme,
    dark: props.dark
  })
}

const handleCopyMarkdown = async () => {
  try {
    const md = formatComponentMarkdown(
      props.entry,
      description.value,
      docsMeta.value,
      templateCode.value
    )
    await navigator.clipboard.writeText(md)
    markdownCopied.value = true
    toast.success(t.value.components.copied)
    setTimeout(() => {
      markdownCopied.value = false
    }, 1500)
  } catch {
    markdownCopied.value = false
  }
}

const handleApplyPatch = (patch: Record<string, string | boolean>) => {
  edits.value = { ...edits.value, ...patch }
}

const handleApplyPropValue = (propName: string, value: string) => {
  edits.value = { ...edits.value, [propName]: value }
}

const handleReset = () => {
  edits.value = {}
  text.value = slotText[props.entry.name] ?? ""
}

const isVModelProp = (propName: string) =>
  props.entry.events.some((ev) => ev === `update:${propName}`)
const propPlaceholder = (field: (typeof props.entry.props)[number]) => {
  const dict = t.value.propPlaceholders as Record<string, string>
  const exact = dict[field.name]
  if (exact) return exact
  if (/Class$/.test(field.name) || field.name === "class") return dict.classFallback
  if (/Delay|Duration/i.test(field.name)) return dict.durationFallback
  if (/Url|Href|Link/i.test(field.name)) return "https://example.com"
  if (/Color/i.test(field.name)) return "#2563eb"
  if (field.type === "number") return "0"
  const readable = field.name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase()
  return `${dict.enterPrefix}${readable}...`
}
</script>

<template>
  <div class="space-y-6">
    <div class="border-border-100 flex flex-wrap items-end justify-between gap-4 border-b pb-4">
      <div>
        <nav
          :aria-label="t.nav.components"
          class="flex flex-wrap items-center gap-1.5 text-xs"
        >
          <a
            href="#/components"
            class="text-fg-500 hover:text-fg focus-visible:ring-primary/40 cursor-pointer rounded-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
            @click.prevent="emit('navigate', 'components')"
          >
            {{ t.nav.components }}
          </a>
          <tact-icon
            class="text-fg-300 shrink-0"
            :icon="ChevronRight"
            :size="14"
          />
          <span
            aria-current="page"
            class="text-fg font-semibold"
          >
            {{ props.entry.name }}
          </span>
        </nav>
        <h1 class="text-h2 text-fg-900 mt-1 font-semibold">
          {{ props.entry.name }}
        </h1>
        <p
          v-if="description"
          class="text-body-sm text-fg-500 mt-1 max-w-2xl"
        >
          {{ description }}
        </p>
      </div>

      <div class="flex max-w-full min-w-0 flex-wrap items-center gap-2">
        <tact-button
          size="sm"
          variant="outline"
          color="neutral"
          :append-icon="ExternalLink"
          @click="handleOpenStackBlitz"
        >
          StackBlitz
        </tact-button>
        <tact-button
          size="sm"
          variant="outline"
          color="neutral"
          :prepend-icon="markdownCopied ? Check : FileText"
          @click="handleCopyMarkdown"
        >
          {{ markdownCopied ? t.components.copied : "Copy Markdown" }}
        </tact-button>
        <tact-button
          size="sm"
          variant="outline"
          color="neutral"
          class="max-w-full min-w-0 shrink"
          :prepend-icon="importCopied ? Check : Copy"
          @click="handleCopyImport"
        >
          <span class="truncate font-mono text-xs">
            {{ importCopied ? t.components.copied : importLine }}
          </span>
        </tact-button>
      </div>
    </div>

    <div
      v-if="relatedSubcomponents.length"
      class="flex flex-wrap items-center gap-2"
    >
      <span class="text-fg-500 text-xs font-medium">{{ t.components.subcomponents }}:</span>
      <tact-button
        v-for="sub in relatedSubcomponents"
        :key="sub"
        size="xs"
        variant="soft"
        color="neutral"
        :href="`#/component/${sub}`"
        @click.prevent="emit('navigate', `component/${sub}`)"
      >
        <span class="font-mono">{{ sub }}</span>
      </tact-button>
    </div>

    <transition
      enter-active-class="transition-opacity duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="expanded"
        aria-hidden="true"
        class="fixed inset-0 z-40 bg-fg/40 backdrop-blur-xs"
        @click="expanded = false"
      />
    </transition>

    <div
      :class="
        expanded
          ? 'animate-in fade-in zoom-in-95 duration-200 fixed inset-4 z-50 flex flex-col sm:inset-6'
          : ''
      "
      @keydown.esc="expanded = false"
    >
      <div
        class="grid items-start gap-6"
        :class="expanded ? 'h-full grid-cols-1' : 'xl:grid-cols-[minmax(0,1fr)_280px]'"
      >
        <tact-card
          class="min-w-0 space-y-4"
          :class="expanded ? 'flex h-full flex-col overflow-hidden shadow-2xl' : undefined"
          :padding="false"
        >
          <div
            ref="sandboxToolbar"
            tabindex="-1"
            class="border-border-100 flex scroll-mt-20 flex-wrap items-center justify-between gap-3 border-b px-4 py-3"
          >
            <div class="flex items-center gap-2">
              <span class="text-body-sm text-fg-900 font-semibold">
                {{ t.components.sandbox }}
              </span>
              <div
                v-if="compare"
                class="flex items-center gap-2 pl-2"
              >
                <span class="text-fg-500 text-xs capitalize">{{ props.theme.preset }} vs.</span>
                <tact-select
                  v-model="preset"
                  size="sm"
                  label="Compare with"
                  hide-label
                  width="w-32"
                  :options="optionsFor(Object.keys(uiPresets))"
                />
              </div>
            </div>

            <div class="flex items-center gap-1">
              <tact-button
                v-for="item in widths"
                :key="item.width"
                size="sm"
                color="neutral"
                :variant="width === item.width ? 'soft' : 'ghost'"
                :icon="item.icon"
                :aria-label="item.label"
                :title="item.label"
                :aria-pressed="width === item.width"
                @click="width = item.width"
              />
              <tact-button
                color="neutral"
                :variant="compare ? 'soft' : 'ghost'"
                size="sm"
                :icon="Columns2"
                aria-label="Compare presets"
                title="Compare presets"
                :aria-pressed="compare"
                @click="compare = !compare"
              />
              <tact-button
                color="neutral"
                variant="ghost"
                size="sm"
                :icon="expanded ? Minimize2 : Maximize2"
                aria-label="Toggle fullscreen"
                title="Toggle fullscreen"
                @click="expanded = !expanded"
              />
            </div>
          </div>

          <div
            class="space-y-4 px-4 pb-4"
            :class="expanded && 'min-h-0 flex-1 overflow-auto'"
          >
            <tact-scroll-block
              v-if="useIframe"
              orientation="horizontal"
              class="border-border-200 bg-surface-100/70 rounded-lg border"
              viewport-class="p-3"
            >
              <div
                class="mx-auto grid max-w-full gap-3"
                :class="compare ? (expanded ? 'md:grid-cols-2' : '2xl:grid-cols-2') : ''"
                :style="{ width: width }"
              >
                <preview-frame
                  v-for="(panel, index) in panels"
                  :key="index"
                  :theme="panel"
                  :dark="props.dark"
                  :name="props.entry.name"
                  :text="text"
                  :values="bindings"
                  class="block rounded-md"
                  :style="{ height: expanded ? '70vh' : '420px' }"
                />
              </div>
            </tact-scroll-block>
            <tact-scroll-block
              v-else
              orientation="horizontal"
              class="border-border-200 bg-surface-100/70 rounded-lg border"
              viewport-class="p-3"
            >
              <div
                class="mx-auto grid min-w-0 max-w-full grid-cols-1 gap-3"
                :class="compare ? (expanded ? 'md:grid-cols-2' : '2xl:grid-cols-2') : ''"
                :style="{ width: width }"
              >
                <component-preview
                  :primary="index === 0"
                  v-for="(panel, index) in panels"
                  :key="index"
                  :theme="panel"
                  :dark="props.dark"
                  :name="props.entry.name"
                  :text="text"
                  :values="bindings"
                />
              </div>
            </tact-scroll-block>

            <code-block
              v-model:tab="activeCodeTab"
              :tabs="codeTabs"
            />

            <div
              v-if="activeCodeTab === 'source' && sourceDeps.length"
              class="border-border-100 bg-surface-50 space-y-2.5 rounded-lg border p-3"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-fg-700 text-xs font-semibold">
                  {{ t.components.sourceDeps }} ({{ sourceDeps.length }})
                </span>
                <span class="text-fg-500 text-xs">{{ t.components.sourceDepsHint }}</span>
              </div>
              <div class="flex flex-wrap gap-1.5">
                <tact-button
                  v-for="dep in sourceDeps"
                  :key="dep.path"
                  size="xs"
                  :variant="dep.isConfig ? 'soft' : 'outline'"
                  :color="dep.isConfig ? 'info' : 'neutral'"
                  :prepend-icon="FileCode2"
                  @click="() => openDependency(dep.path)"
                >
                  <span class="font-mono">{{ dep.label }}</span>
                </tact-button>
              </div>
              <tact-alert
                v-if="hasConfigDep"
                color="info"
                variant="soft"
              >
                {{ t.components.sourceConfigNote }}
              </tact-alert>
            </div>
          </div>
        </tact-card>

        <tact-card
          v-if="!expanded"
          :padding="false"
          class="min-w-0 overflow-hidden xl:sticky xl:top-20"
        >
          <div class="border-border-100 flex items-center justify-between border-b px-4 py-3">
            <h2 class="text-body-sm text-fg-900 font-semibold">{{ t.components.properties }}</h2>
            <tact-button
              size="xs"
              variant="ghost"
              color="neutral"
              :icon="RotateCcw"
              :title="t.themes.actions.reset"
              :aria-label="t.themes.actions.reset"
              @click="handleReset"
            />
          </div>

          <tact-scroll-block
            class="xl:max-h-[calc(100vh-11rem)]"
            viewport-class="p-4"
          >
            <div class="space-y-4">
              <tact-input
                v-if="props.entry.name in slotText"
                v-model="text"
                size="sm"
                :label="t.components.content"
                :placeholder="slotText[props.entry.name] || 'Enter content...'"
              />

              <tact-select
                v-if="props.entry.name === 'TactDiagram'"
                label="Diagram"
                :options="optionsFor(Object.keys(diagramSamples))"
                :model-value="
                  Object.keys(diagramSamples).find(
                    (k) => diagramSamples[k as keyof typeof diagramSamples] === values.source
                  )
                "
                width="w-full"
                size="sm"
                @update:model-value="
                  (v) => (edits.source = diagramSamples[v as keyof typeof diagramSamples])
                "
              />
              <tact-select
                v-if="props.entry.name === 'TactHotspot'"
                label="Trigger"
                :options="optionsFor(['Marker', 'Text', 'Button'])"
                :model-value="String(values.triggerKind ?? 'Marker')"
                width="w-full"
                size="sm"
                @update:model-value="(v) => (edits.triggerKind = v)"
              />
              <tact-select
                v-if="props.entry.name === 'TactFlowCanvas'"
                label="Scenario"
                :options="
                  optionsFor(['Editor', 'Read only', 'External palette', 'Custom nodes', 'Minimap'])
                "
                :model-value="String(values.scenario ?? 'Editor')"
                width="w-full"
                size="sm"
                @update:model-value="(v) => (edits.scenario = v)"
              />

              <template
                v-for="field in controls"
                :key="field.name"
              >
                <tact-switch
                  v-if="field.type === 'boolean'"
                  :model-value="!!values[field.name]"
                  :label="field.name"
                  :ui="{ root: 'w-full' }"
                  @update:model-value="(v) => (edits[field.name] = v)"
                />

                <div
                  v-else-if="choices(field).length > 1 && choices(field).length <= 5"
                  class="space-y-1.5"
                >
                  <span class="text-body-sm text-fg-700 block font-medium">{{ field.name }}</span>
                  <div class="flex flex-wrap gap-1.5">
                    <tact-button
                      v-for="opt in choices(field)"
                      :key="opt"
                      size="xs"
                      :color="String(values[field.name] ?? '') === opt ? 'primary' : 'neutral'"
                      :variant="String(values[field.name] ?? '') === opt ? 'soft' : 'outline'"
                      :aria-pressed="String(values[field.name] ?? '') === opt"
                      @click="edits[field.name] = opt"
                    >
                      {{ opt }}
                    </tact-button>
                  </div>
                </div>

                <tact-select
                  v-else-if="choices(field).length > 5"
                  :label="field.name"
                  :options="optionsFor(choices(field))"
                  :model-value="String(values[field.name] ?? '')"
                  width="w-full"
                  size="sm"
                  :placeholder="t.components.default"
                  @update:model-value="(v) => (edits[field.name] = v)"
                />

                <tact-textarea
                  v-else-if="
                    field.name === 'source' &&
                    ['tact-ui/markdown', 'tact-ui/diagrams'].includes(props.entry.pkg ?? '')
                  "
                  :label="field.name"
                  :rows="6"
                  resize="vertical"
                  :model-value="String(values[field.name] ?? '')"
                  @update:model-value="(value) => (edits[field.name] = value)"
                />

                <tact-input
                  v-else
                  :label="field.name"
                  size="sm"
                  :type="field.type === 'number' ? 'number' : 'text'"
                  :placeholder="propPlaceholder(field)"
                  :model-value="String(values[field.name] ?? '')"
                  @update:model-value="
                    (v) => (edits[field.name] = field.type === 'number' ? Number(v) : v)
                  "
                />
              </template>

              <p
                v-if="!controls.length && !(props.entry.name in slotText)"
                class="text-fg-500 text-xs"
              >
                {{ t.components.seeApiHint }}
              </p>
            </div>
          </tact-scroll-block>
        </tact-card>
      </div>
    </div>

    <variant-showcase
      :entry="props.entry"
      :theme="props.theme"
      :dark="props.dark"
      :text="text"
      @apply="handleApplyPatch"
    />

    <tact-card
      id="api"
      class="scroll-mt-20 space-y-6"
    >
      <div class="border-border-100 border-b pb-3">
        <h2 class="text-h4 text-fg-900 font-semibold">{{ t.components.api }}</h2>
        <p class="text-fg-500 mt-0.5 text-xs">{{ t.components.clickToApply }}</p>
      </div>

      <div class="space-y-3">
        <h3 class="text-body-sm text-fg-900 font-semibold">
          {{ t.components.props }} ({{ props.entry.props.length }})
        </h3>
        <tact-table>
          <tact-table-header>
            <tact-table-row>
              <tact-table-head>{{ t.components.name }}</tact-table-head>
              <tact-table-head>{{ t.components.type }}</tact-table-head>
              <tact-table-head>{{ t.components.default }}</tact-table-head>
            </tact-table-row>
          </tact-table-header>
          <tact-table-body>
            <tact-table-row
              v-for="field in props.entry.props"
              :key="field.name"
            >
              <tact-table-cell class="align-top font-mono text-xs font-semibold">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="text-fg-900">{{ field.name }}</span>
                  <tact-status-badge
                    v-if="field.required"
                    size="xxs"
                    color="danger"
                    variant="soft"
                    :label="t.components.required"
                  />
                  <tact-status-badge
                    v-if="isVModelProp(field.name)"
                    size="xxs"
                    color="info"
                    variant="soft"
                    label="v-model"
                  />
                </div>
              </tact-table-cell>

              <tact-table-cell class="align-top font-mono text-xs">
                <div
                  v-if="choices(field).length > 1"
                  class="flex flex-wrap gap-1"
                >
                  <button
                    v-for="opt in choices(field)"
                    :key="opt"
                    type="button"
                    class="rounded-xs border px-1.5 py-0.5 font-mono text-[11px] transition-colors"
                    :class="
                      String(values[field.name] ?? '') === opt
                        ? 'border-primary bg-primary-50 text-primary font-semibold'
                        : 'border-border-200 bg-surface-50 text-fg-700 hover:border-primary/50 hover:text-primary'
                    "
                    @click="handleApplyPropValue(field.name, opt)"
                  >
                    "{{ opt }}"
                  </button>
                </div>
                <span
                  v-else
                  class="text-fg-700 break-words"
                >
                  {{ field.type }}
                </span>
              </tact-table-cell>

              <tact-table-cell class="text-fg-500 align-top font-mono text-xs">
                <code
                  v-if="field.initial"
                  class="bg-surface-100 text-fg-700 rounded-xs px-1.5 py-0.5"
                >
                  {{ field.initial }}
                </code>
                <span v-else>—</span>
              </tact-table-cell>
            </tact-table-row>
          </tact-table-body>
        </tact-table>
      </div>

      <div class="grid gap-4 md:grid-cols-2">
        <div class="border-border-200 bg-surface-50 space-y-2 rounded-lg border p-4">
          <h3 class="text-body-sm text-fg-900 font-semibold">
            {{ t.components.events }} ({{ props.entry.events.length }})
          </h3>
          <div class="flex flex-wrap gap-1.5">
            <code
              v-for="item in props.entry.events"
              :key="item"
              class="border-border-200 bg-surface text-fg-700 rounded-xs border px-2 py-0.5 font-mono text-xs break-all"
            >
              {{ item }}
            </code>
            <span
              v-if="!props.entry.events.length"
              class="text-fg-500 text-xs"
            >
              —
            </span>
          </div>
        </div>

        <div class="border-border-200 bg-surface-50 space-y-2 rounded-lg border p-4">
          <h3 class="text-body-sm text-fg-900 font-semibold">
            {{ t.components.slots }} ({{ props.entry.slots.length }})
          </h3>
          <div class="flex flex-wrap gap-1.5">
            <code
              v-for="item in props.entry.slots"
              :key="item"
              class="border-border-200 bg-surface text-fg-700 rounded-xs border px-2 py-0.5 font-mono text-xs break-all"
            >
              #{{ item }}
            </code>
            <span
              v-if="!props.entry.slots.length"
              class="text-fg-500 text-xs"
            >
              —
            </span>
          </div>
        </div>
      </div>

      <div
        v-if="
          props.entry.methods.length ||
          props.entry.dataAttributes.length ||
          props.entry.cssTokens.length
        "
        class="grid gap-4 md:grid-cols-3"
      >
        <div
          v-if="props.entry.methods.length"
          class="border-border-200 bg-surface-50 space-y-2 rounded-lg border p-4"
        >
          <h3 class="text-body-sm text-fg-900 font-semibold">
            Exposed methods ({{ props.entry.methods.length }})
          </h3>
          <div class="flex flex-wrap gap-1.5">
            <code
              v-for="method in props.entry.methods"
              :key="method"
              class="border-border-200 bg-surface text-fg-700 rounded-xs border px-2 py-0.5 font-mono text-xs"
            >
              {{ method }}()
            </code>
          </div>
        </div>

        <div
          v-if="props.entry.dataAttributes.length"
          class="border-border-200 bg-surface-50 space-y-2 rounded-lg border p-4"
        >
          <h3 class="text-body-sm text-fg-900 font-semibold">
            Data attributes ({{ props.entry.dataAttributes.length }})
          </h3>
          <div class="flex flex-wrap gap-1.5">
            <code
              v-for="attr in props.entry.dataAttributes"
              :key="attr"
              class="border-border-200 bg-surface text-fg-700 rounded-xs border px-2 py-0.5 font-mono text-xs"
            >
              [{{ attr }}]
            </code>
          </div>
        </div>

        <div
          v-if="props.entry.cssTokens.length"
          class="border-border-200 bg-surface-50 space-y-2 rounded-lg border p-4"
        >
          <h3 class="text-body-sm text-fg-900 font-semibold">
            CSS tokens ({{ props.entry.cssTokens.length }})
          </h3>
          <div class="flex flex-wrap gap-1.5">
            <code
              v-for="token in props.entry.cssTokens"
              :key="token"
              class="border-border-200 bg-surface text-fg-700 rounded-xs border px-2 py-0.5 font-mono text-xs"
            >
              {{ token }}
            </code>
          </div>
        </div>
      </div>

      <div
        v-if="docsMeta?.keyboard?.length"
        class="space-y-2.5"
      >
        <h3 class="text-body-sm text-fg-900 font-semibold">
          Keyboard interactions ({{ docsMeta.keyboard.length }})
        </h3>
        <tact-table>
          <tact-table-header>
            <tact-table-row>
              <tact-table-head>Key</tact-table-head>
              <tact-table-head>Behavior</tact-table-head>
            </tact-table-row>
          </tact-table-header>
          <tact-table-body>
            <tact-table-row
              v-for="shortcut in docsMeta.keyboard"
              :key="shortcut.key"
            >
              <tact-table-cell class="font-mono text-xs font-semibold">
                <code
                  class="border-border-200 bg-surface-100 text-fg-900 rounded-xs border px-1.5 py-0.5"
                >
                  {{ shortcut.key }}
                </code>
              </tact-table-cell>
              <tact-table-cell class="text-fg-700 text-xs">
                {{ shortcut.description }}
              </tact-table-cell>
            </tact-table-row>
          </tact-table-body>
        </tact-table>
      </div>

      <div
        v-if="props.entry.parts.length"
        class="space-y-2.5"
      >
        <h3 class="text-body-sm text-fg-900 font-semibold">
          {{ t.components.uiParts }} ({{ props.entry.parts.length }})
        </h3>
        <code-block
          compact
          :code="uiPartsCode"
          :label="`${props.entry.name} · :ui`"
        />
      </div>
    </tact-card>
    <tact-drawer
      v-model="depDrawerOpen"
      size="lg"
      :title="activeDepPath.replace(/^src\//, '')"
      :show-back="depHistory.length > 1"
      @back="handleDepBack"
    >
      <div class="space-y-4">
        <tact-alert
          v-if="activeDepPath.endsWith('/useUiKitConfig.ts')"
          color="info"
          variant="soft"
        >
          {{ t.components.sourceConfigNote }}
        </tact-alert>
        <code-block
          :label="activeDepPath"
          :code="depCode"
        />
        <div
          v-if="depNested.length"
          class="space-y-2"
        >
          <span class="text-fg-700 block text-xs font-semibold">
            {{ t.components.sourceDeps }} ({{ depNested.length }})
          </span>
          <div class="flex flex-wrap gap-1.5">
            <tact-button
              v-for="dep in depNested"
              :key="dep.path"
              size="xs"
              :variant="dep.isConfig ? 'soft' : 'outline'"
              :color="dep.isConfig ? 'info' : 'neutral'"
              :prepend-icon="FileCode2"
              @click="() => openDependency(dep.path)"
            >
              <span class="font-mono">{{ dep.label }}</span>
            </tact-button>
          </div>
        </div>
      </div>
    </tact-drawer>
  </div>
</template>
