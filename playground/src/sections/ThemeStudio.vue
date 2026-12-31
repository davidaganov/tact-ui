<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch } from "vue"
import { DialogDescription, DialogTitle } from "reka-ui"
import {
  ArrowRight,
  Bookmark,
  Code2,
  ExternalLink,
  Eye,
  Layers,
  Maximize2,
  Minimize2,
  Monitor,
  Redo2,
  RotateCcw,
  Share2,
  Smartphone,
  Trash2,
  Undo2,
  Upload,
  X
} from "@lucide/vue"
import {
  auditUiTheme,
  fontPresets,
  resolveUiTheme,
  semanticColors,
  type TabStripOption,
  TactButton,
  TactDialog,
  TactInput,
  TactScrollBlock,
  TactSearchField,
  TactStatusBadge,
  TactTable,
  TactTableBody,
  TactTableCell,
  TactTableHead,
  TactTableHeader,
  TactTableRow,
  TactTabStrip,
  type UiPreset,
  uiThemeTokens,
  useToast
} from "../../../src"
import ThemePresetBar from "../components/ThemePresetBar.vue"
import type { StudioPickedComponent, StudioScene } from "../components/themeStudio/previewProtocol"
import StudioContrastDialog from "../components/themeStudio/StudioContrastDialog.vue"
import StudioControls from "../components/themeStudio/StudioControls.vue"
import StudioExport from "../components/themeStudio/StudioExport.vue"
import StudioImportDialog from "../components/themeStudio/StudioImportDialog.vue"
import StudioPreviewFrame from "../components/themeStudio/StudioPreviewFrame.vue"
import { usePlaygroundI18n } from "../i18n"
import type { ThemeTab } from "../navigation"
import type { CuratedTheme } from "../themeStudio/curatedThemes"
import {
  parseLegacyThemeCollection,
  type ThemeStudioDraft,
  useThemeStudioDraft
} from "../themeStudio/draft"
import { parseStudioImport } from "../themeStudio/export"
import {
  buildShareUrl,
  clearShareParam,
  decodeStudioDraft,
  readShareParam
} from "../themeStudio/share"
import type { SiteTheme } from "../themeStudio/siteTheme"

const OklchScalesCard = defineAsyncComponent(() => import("../components/OklchScalesCard.vue"))

const props = withDefaults(
  defineProps<{
    dark?: boolean
  }>(),
  {
    dark: false
  }
)

const theme = defineModel<SiteTheme>({ required: true })
const tab = defineModel<ThemeTab>("tab", { default: "overview" })
const curatedSelection = defineModel<CuratedTheme | null>("curated", { default: null })
const presetSelection = defineModel<UiPreset | null>("presetRequest", { default: null })
const liveSiteTheme = defineModel<boolean>("liveSiteTheme", { default: true })
const fullscreen = defineModel<boolean>("fullscreen", { default: false })
const emit = defineEmits<{
  "set-dark": [dark: boolean]
  "apply-site-theme": [theme: SiteTheme]
  "reset-site-theme": []
  "open-component": [name: string]
  "open-figma": []
}>()
const { lang, t } = usePlaygroundI18n()
const toast = useToast()
const editor = useThemeStudioDraft(theme.value)
const siteTheme = computed<SiteTheme>(() => ({
  ...editor.theme.value,
  tokens: editor.tokens.value
}))
watch(
  siteTheme,
  (value) => {
    theme.value = value
  },
  { immediate: true }
)
watch(presetSelection, (preset) => {
  if (!preset) return
  choosePreset(preset)
  presetSelection.value = null
})
watch(curatedSelection, (entry) => {
  if (!entry) return
  chooseCurated(entry)
  curatedSelection.value = null
})
const report = computed(() => auditUiTheme(editor.theme.value, editor.tokens.value))
const scheme = computed<"light" | "dark">(() => (props.dark ? "dark" : "light"))
type StageScene = StudioScene | "tokens"

const allScenes: readonly StageScene[] = ["cards", "application", "tokens"]

const scene = ref<StageScene>(tab.value === "tokens" ? "tokens" : "cards")
watch(tab, (value) => {
  if (value === "tokens") scene.value = "tokens"
})
watch(scene, (value) => {
  if (value === "tokens" && tab.value !== "tokens") tab.value = "tokens"
  else if (value !== "tokens" && tab.value === "tokens") tab.value = "overview"
})
const isIframeScene = computed(() => scene.value !== "tokens")
const iframeScene = computed<StudioScene>(() =>
  isIframeScene.value ? (scene.value as StudioScene) : "cards"
)
const mobile = ref(false)
const pane = ref<"edit" | "preview">("edit")
const savedThemes = ref<Array<{ name: string; draft: ThemeStudioDraft }>>([])
const savedName = ref("")
const saving = ref(false)
const SAVES_KEY = "tact-ui:studio-saves:v2"
function loadSaved() {
  try {
    savedThemes.value = parseLegacyThemeCollection(
      JSON.parse(
        localStorage.getItem(SAVES_KEY) ?? localStorage.getItem("tact-ui:builder:v1") ?? "[]"
      )
    )
  } catch {
    savedThemes.value = []
  }
}
function persistSaved() {
  try {
    localStorage.setItem(SAVES_KEY, JSON.stringify(savedThemes.value))
  } catch {
    toast.warning(copy.value.unsaved)
  }
}
function saveNamed() {
  const name = savedName.value.trim().slice(0, 40)
  if (!name) return
  const clone = parseLegacyThemeCollection([{ name, draft: editor.draft.value }])[0]
  if (!clone) return
  savedThemes.value = [...savedThemes.value.filter((item) => item.name !== name), clone]
  persistSaved()
  saving.value = false
  savedName.value = ""
}
function removeSaved(name: string) {
  savedThemes.value = savedThemes.value.filter((item) => item.name !== name)
  persistSaved()
}
const inspect = ref(false)
const pickedComponent = ref<StudioPickedComponent | null>(null)
const auditOpen = ref(false)
const openExport = ref(false)
const openImport = ref(false)
const tokenQuery = ref("")
const tokenEdit = ref("")
const tokenValue = ref("")
const tokenEntries = computed(() => {
  const values = { ...uiThemeTokens(editor.theme.value), ...editor.tokens.value }
  const query = tokenQuery.value.trim().toLowerCase()
  return Object.entries(values).filter(
    ([name, value]) => !query || (name + " " + value).toLowerCase().includes(query)
  )
})
const sceneGlassStyle = computed(() => {
  const tokens: Record<string, string> = {
    ...uiThemeTokens(editor.theme.value),
    ...editor.tokens.value
  }
  if (tokens["--ui-glass-enabled"] !== "1") return
  return {
    "--ui-glass-enabled": tokens["--ui-glass-enabled"],
    "--ui-glass-refraction": tokens["--ui-glass-refraction"],
    "--ui-dur": tokens["--ui-dur"]
  }
})
const typographySpecimenStyle = computed(() => {
  const tokens: Record<string, string> = {
    ...uiThemeTokens(editor.theme.value),
    ...editor.tokens.value
  }
  const result: Record<string, string> = {}
  for (const key of [
    "--ui-font-display",
    "--ui-font-body",
    "--ui-heading-weight",
    "--ui-tracking",
    "--ui-line-height",
    "--ui-type-scale"
  ]) {
    if (tokens[key]) result[key] = tokens[key]
  }
  return result
})
function editToken(name: string, value: string) {
  tokenEdit.value = name
  tokenValue.value = value
}
function setToken() {
  if (!editor.set(["tokens", tokenEdit.value.trim()], tokenValue.value.trim()))
    toast.warning(copy.value.invalid)
}
const importInput = ref<HTMLInputElement>()
const focusTarget = ref("")
const focusNonce = ref(0)
const upcomingPreset = ref<UiPreset | null>(null)
const activeCuratedId = ref("")
const root = ref<HTMLElement>()
const dictionary = {
  en: {
    eyebrow: "TACTUI / DESIGN WORKBENCH",
    heading: "Theme Studio",
    description: "Design a theme in context. Tune it down to the component.",
    canvas: "Live canvas",
    audit: "Audit",
    read: "Read the theme audit",
    preview: "Preview",
    controls: "Edit theme",
    inspectHint: "Click any component in the preview to inspect · Esc to exit",
    openComponent: "Open component",
    light: "Light",
    dark: "Dark",
    desktop: "Desktop",
    phone: "Phone",
    tools: "More",
    undo: "Undo",
    redo: "Redo",
    inspect: "Pick component",
    import: "Import",
    export: "Code",
    figma: "Figma",
    reset: "Reset",
    apply: "Apply to site",
    resetSite: "Reset site theme",
    saved: "Draft saved on this device",
    imported: "Theme imported",
    shared: "This is the theme from the link. Your own draft was replaced.",
    restoreDraft: "Bring my draft back",
    invalid: "Invalid or unsupported theme file",
    choose: "Switch base preset?",
    chooseDescription:
      "You have custom overrides on top of the current preset. Choose how to apply the new base.",
    keep: "Keep overrides",
    fresh: "Use clean preset",
    cancel: "Cancel",
    close: "Close",
    save: "Save",
    saveTitle: "Save theme",
    name: "Theme name",
    savedThemes: "Saved themes",
    load: "Load theme",
    remove: "Remove saved copy",
    unsaved: "Saved only in this tab: browser storage is unavailable",
    tokens: "Tokens",
    findToken: "Search tokens",
    setToken: "Set override",
    clearToken: "Inherit",
    noIssues: "No issues in the theme audit.",
    auditTitle: "Theme audit",
    resize: "Resize theme controls",
    share: "Share",
    shareCopied: "Share link copied",
    paletteHeading: "Palette",
    typographyHeading: "Typography",
    labels: {
      cards: "Dashboard",
      application: "Application",
      tokens: "Tokens"
    }
  },
  ru: {
    eyebrow: "TACTUI / РЕДАКТОР ДИЗАЙНА",
    heading: "Студия тем",
    description: "Настраивай тему на живом экране, вплоть до отдельных компонентов.",
    canvas: "Живой холст",
    audit: "Аудит",
    read: "Открыть аудит темы",
    preview: "Превью",
    controls: "Настройки",
    inspectHint: "Кликните по любому компоненту в превью · Esc — выход",
    openComponent: "Открыть компонент",
    light: "Светлая",
    dark: "Тёмная",
    desktop: "Десктоп",
    phone: "Телефон",
    tools: "Ещё",
    undo: "Отменить",
    redo: "Повторить",
    inspect: "Выбрать компонент",
    import: "Импорт",
    export: "Код",
    figma: "Figma",
    reset: "Сброс",
    apply: "Применить к сайту",
    resetSite: "Сбросить тему сайта",
    saved: "Черновик хранится на этом устройстве",
    imported: "Тема импортирована",
    shared: "Открыта тема из ссылки. Она заменила ваш черновик.",
    restoreDraft: "Вернуть мой черновик",
    invalid: "Не удалось импортировать тему",
    choose: "Сменить базовый пресет?",
    chooseDescription:
      "У текущей темы есть ручные правки. Выбери, сохранить их поверх нового пресета или сбросить.",
    keep: "Сохранить правки",
    fresh: "Чистый пресет",
    cancel: "Отмена",
    close: "Закрыть",
    save: "Сохранить",
    saveTitle: "Сохранить тему",
    name: "Название темы",
    savedThemes: "Сохранённые темы",
    load: "Загрузить тему",
    remove: "Удалить сохранённую копию",
    unsaved: "Черновик остался только в этой вкладке: хранилище недоступно",
    tokens: "Токены",
    findToken: "Поиск токенов",
    setToken: "Переопределить",
    clearToken: "Наследовать",
    noIssues: "Аудит темы не нашёл проблем.",
    auditTitle: "Аудит темы",
    resize: "Ширина настроек",
    share: "Поделиться",
    shareCopied: "Ссылка на тему скопирована",
    paletteHeading: "Палитра",
    typographyHeading: "Типографика",
    labels: {
      cards: "Дашборд",
      application: "Приложение",
      tokens: "Токены"
    }
  }
} as const
const copy = computed(() => dictionary[lang.value])
const sceneOptions = computed<TabStripOption[]>(() =>
  allScenes.map((entry) => ({
    value: entry,
    label: copy.value.labels[entry]
  }))
)
function handleSceneChange(value: string) {
  scene.value = value as StageScene
}
const openControl = (target: string) => {
  focusTarget.value = target
  focusNonce.value++
  pane.value = "edit"
}
function pick(payload: StudioPickedComponent) {
  pickedComponent.value = payload
  openControl(payload.component)
}
function exitInspect() {
  inspect.value = false
  pickedComponent.value = null
}
watch(inspect, (active) => {
  if (!active) pickedComponent.value = null
})
function choosePreset(preset: UiPreset) {
  activeCuratedId.value = ""
  if (preset === editor.draft.value.basePreset && !Object.keys(editor.draft.value.overrides).length)
    return
  if (Object.keys(editor.draft.value.overrides).length) upcomingPreset.value = preset
  else editor.rebase(preset, false)
}
function chooseCurated(entry: CuratedTheme) {
  activeCuratedId.value = entry.id
  editor.replace(entry.draft)
}
function presetSwatches(preset: UiPreset) {
  const resolved = resolveUiTheme({ preset })
  const tokens = uiThemeTokens(resolved)
  return [
    resolved.accent,
    resolved.colors.secondary ?? semanticColors.secondary,
    tokens["--ui-surface"] ?? "#ffffff"
  ]
}
const currentPresetSwatches = computed(() => presetSwatches(editor.draft.value.basePreset))
const upcomingPresetSwatches = computed(() =>
  upcomingPreset.value ? presetSwatches(upcomingPreset.value) : []
)
function confirmPreset(keep: boolean) {
  if (upcomingPreset.value) editor.rebase(upcomingPreset.value, keep)
  upcomingPreset.value = null
}
async function importFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ""
  if (!file) return
  try {
    if (file.size > 65_536 || !editor.replace(parseStudioImport(await file.text()))) throw Error()
    toast.success(copy.value.imported)
  } catch {
    toast.warning(copy.value.invalid)
  }
}
function shortcut(event: KeyboardEvent) {
  if (event.key === "Escape" && inspect.value) {
    exitInspect()
    return
  }
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing) return
  if (
    event.target instanceof HTMLElement &&
    (event.target.matches("input, textarea, select") || event.target.isContentEditable)
  )
    return
  const key = event.key.toLowerCase()
  if (key !== "z" && key !== "y") return
  event.preventDefault()
  if (key === "y" || event.shiftKey) editor.redo()
  else editor.undo()
}
function selectIssue(issue: (typeof report.value.issues)[number]) {
  if (issue.scheme) emit("set-dark", issue.scheme === "dark")
  openControl(issue.id)
}

async function handleShareUrl() {
  try {
    const url = buildShareUrl(editor.draft.value)
    await navigator.clipboard.writeText(url)
    toast.success(copy.value.shareCopied)
  } catch {
    toast.warning(copy.value.invalid)
  }
}

function handlePasteImport(payload: unknown) {
  if (!editor.replace(payload)) {
    toast.warning(copy.value.invalid)
    return
  }
  toast.success(copy.value.imported)
}

function handleLoadSavedByName(name: string) {
  const entry = savedThemes.value.find((item) => item.name === name)
  if (entry) {
    activeCuratedId.value = ""
    editor.replace(entry.draft)
    saving.value = false
  }
}

function openShared(shared: string) {
  clearShareParam()
  const own = editor.draft.value
  const isSaved = editor.storageStatus.value === "saved"
  try {
    if (!editor.replace(decodeStudioDraft(shared))) return
  } catch {
    return // The link is damaged
  }
  if (!isSaved || editor.draft.value === own) return
  toast.info(copy.value.shared, {
    timeout: 0,
    actions: [
      {
        text: copy.value.restoreDraft,
        handler: (id) => {
          editor.replace(own)
          toast.close(id)
        }
      }
    ]
  })
}

onMounted(() => {
  loadSaved()
  const shared = readShareParam()
  if (shared) openShared(shared)
  window.addEventListener("keydown", shortcut)
})
onUnmounted(() => {
  window.removeEventListener("keydown", shortcut)
})
</script>

<template>
  <section
    ref="root"
    class="studio"
    :class="{ 'studio-is-fullscreen': fullscreen }"
    data-testid="theme-studio"
  >
    <h1 class="sr-only">{{ t.themes.title }}</h1>

    <div class="studio-mobile-tabs">
      <tact-button
        variant="ghost"
        color="neutral"
        size="sm"
        type="button"
        :aria-pressed="pane === 'edit'"
        @click="pane = 'edit'"
      >
        {{ copy.controls }}
      </tact-button>
      <tact-button
        variant="ghost"
        color="neutral"
        size="sm"
        type="button"
        :aria-pressed="pane === 'preview'"
        @click="pane = 'preview'"
      >
        {{ copy.preview }}
      </tact-button>
    </div>
    <div class="studio-workspace">
      <aside
        class="studio-settings studio-stack-pane"
        :class="{ 'studio-pane-hidden': pane !== 'edit' }"
        :aria-label="copy.controls"
      >
        <studio-controls
          class="min-h-0 flex-1"
          :editor="editor"
          :scheme="scheme"
          :issues="report.issues"
          :saved-names="savedThemes.map((item) => item.name)"
          :active-curated-id="activeCuratedId"
          :live-site-theme="liveSiteTheme"
          :focus-target="focusTarget"
          :focus-nonce="focusNonce"
          :route-tab="tab"
          @navigate-tab="tab = $event"
          @select-preset="choosePreset"
          @select-curated="chooseCurated"
          @load-saved="handleLoadSavedByName"
          @update:live-site-theme="liveSiteTheme = $event"
          @apply-site-theme="emit('apply-site-theme', siteTheme)"
          @reset-site-theme="emit('reset-site-theme')"
        />
      </aside>
      <div
        class="studio-stage studio-stack-pane"
        :class="{ 'studio-pane-hidden': pane !== 'preview' }"
      >
        <div class="studio-action-bar">
          <div class="studio-action-left">
            <transition name="studio-picker">
              <div
                v-if="fullscreen"
                class="flex items-center gap-1.5"
                data-testid="studio-fullscreen-preset"
              >
                <theme-preset-bar
                  inline
                  :model-value="editor.theme.value.preset"
                  :active-curated-id="activeCuratedId"
                  :saved-names="savedThemes.map((item) => item.name)"
                  :live-site-theme="liveSiteTheme"
                  @select="choosePreset"
                  @select-curated="chooseCurated"
                  @load-saved="handleLoadSavedByName"
                  @update:live-site-theme="liveSiteTheme = $event"
                  @apply-site-theme="emit('apply-site-theme', siteTheme)"
                  @reset-site-theme="emit('reset-site-theme')"
                />
              </div>
            </transition>
          </div>

          <div class="studio-action-right">
            <tact-button
              data-testid="studio-audit"
              :aria-expanded="auditOpen"
              :title="copy.read"
              color="neutral"
              variant="ghost"
              size="sm"
              @click="auditOpen = !auditOpen"
            >
              <span
                class="studio-audit-dot"
                :data-clean="report.issues.length === 0"
                aria-hidden="true"
              />
              {{ copy.audit }} · {{ report.issues.length }}
            </tact-button>
            <span
              class="studio-sep"
              aria-hidden="true"
            />
            <div class="studio-actions">
              <input
                ref="importInput"
                data-testid="studio-import"
                type="file"
                hidden
                accept=".json,.ts"
                @change="importFile"
              />
              <tact-button
                data-testid="studio-undo"
                :icon="Undo2"
                :disabled="!editor.canUndo.value"
                :aria-label="copy.undo"
                :title="copy.undo"
                color="neutral"
                variant="ghost"
                size="sm"
                @click="editor.undo"
              />
              <tact-button
                data-testid="studio-redo"
                :icon="Redo2"
                :disabled="!editor.canRedo.value"
                :aria-label="copy.redo"
                :title="copy.redo"
                color="neutral"
                variant="ghost"
                size="sm"
                @click="editor.redo"
              />
              <span
                class="studio-sep"
                aria-hidden="true"
              />
              <tact-button
                :icon="RotateCcw"
                :aria-label="copy.reset"
                :title="copy.reset"
                color="neutral"
                variant="ghost"
                size="sm"
                @click="editor.resetAll"
              />
              <tact-button
                :icon="Upload"
                :aria-label="copy.import"
                :title="copy.import"
                color="neutral"
                variant="ghost"
                size="sm"
                @click="openImport = true"
              />
              <tact-button
                :icon="Share2"
                :aria-label="copy.share"
                :title="copy.share"
                color="neutral"
                variant="ghost"
                size="sm"
                @click="handleShareUrl"
              />
              <tact-button
                :icon="Bookmark"
                :aria-label="copy.save"
                :title="copy.save"
                color="neutral"
                variant="ghost"
                size="sm"
                @click="saving = true"
              />
              <span
                class="studio-sep"
                aria-hidden="true"
              />
              <tact-button
                data-testid="studio-figma"
                variant="outline"
                color="neutral"
                size="sm"
                :prepend-icon="Layers"
                @click="emit('open-figma')"
              >
                {{ copy.figma }}
              </tact-button>
              <tact-button
                data-testid="studio-export"
                :prepend-icon="Code2"
                size="sm"
                @click="openExport = true"
              >
                {{ copy.export }}
              </tact-button>
            </div>
          </div>
        </div>

        <div class="studio-sub-bar">
          <div
            class="studio-scenes"
            data-testid="studio-scene"
            data-ui-glass-scope
            :style="sceneGlassStyle"
          >
            <tact-tab-strip
              :model-value="scene"
              :options="sceneOptions"
              variant="segmented"
              size="sm"
              @update:model-value="handleSceneChange"
            />
          </div>
          <div class="studio-tools">
            <tact-button
              data-testid="studio-viewport"
              class="max-sm:hidden"
              :icon="mobile ? Monitor : Smartphone"
              :aria-pressed="mobile"
              :aria-label="mobile ? copy.desktop : copy.phone"
              :title="mobile ? copy.desktop : copy.phone"
              color="neutral"
              :variant="mobile ? 'soft' : 'ghost'"
              size="xs"
              @click="mobile = !mobile"
            />
            <tact-button
              :icon="Eye"
              :aria-pressed="inspect"
              :aria-label="copy.inspect"
              :title="copy.inspect"
              color="neutral"
              :variant="inspect ? 'soft' : 'ghost'"
              size="xs"
              @click="inspect = !inspect"
            />
            <tact-button
              class="max-sm:hidden"
              :icon="fullscreen ? Minimize2 : Maximize2"
              :aria-pressed="fullscreen"
              :aria-label="fullscreen ? 'Exit full screen' : 'Full screen'"
              :title="fullscreen ? 'Exit full screen' : 'Full screen'"
              color="neutral"
              :variant="fullscreen ? 'soft' : 'ghost'"
              size="xs"
              @click="fullscreen = !fullscreen"
            />
          </div>
        </div>
        <transition
          name="studio-scene"
          mode="out-in"
        >
          <tact-scroll-block
            v-if="!isIframeScene"
            key="tokens"
            class="bg-background min-h-0 flex-1"
            type="hover"
          >
            <div class="mx-auto max-w-5xl space-y-10 p-6">
              <section class="space-y-3">
                <h2 class="text-h4 text-fg-900 font-medium">{{ copy.paletteHeading }}</h2>
                <oklch-scales-card
                  :theme="editor.theme.value"
                  :dark="scheme === 'dark'"
                />
              </section>

              <section class="border-border-200 space-y-4 border-t pt-8">
                <div class="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 class="text-h4 text-fg-900 font-medium">{{ copy.typographyHeading }}</h2>
                  <p class="text-fg-500 font-mono text-xs">
                    {{ fontPresets[editor.theme.value.typography.preset].join(" / ") }}
                  </p>
                </div>
                <div
                  class="space-y-4"
                  :style="typographySpecimenStyle"
                >
                  <p class="text-h1 text-fg-900">The art of everyday interfaces</p>
                  <p class="text-h3 text-fg-900">Точность в деталях и ритме</p>
                  <p class="text-body text-fg-700 max-w-2xl leading-relaxed">
                    A harmonious scale of headings, body copy, and tabular figures rendered live
                    with your active font pairing, weight separation, tracking, and line-height.
                  </p>
                  <div class="border-border-100 text-h3 text-fg-900 border-t pt-4 tabular-nums">
                    0123456789 · $12,490.85 · +18.4%
                  </div>
                  <p class="text-body-sm text-fg-500 font-mono tabular-nums">
                    Aa Bb Cc · Аа Бб Вв · 09:41:28 UTC
                  </p>
                </div>
              </section>

              <section
                class="border-border-200 space-y-4 border-t pt-8"
                :aria-label="copy.tokens"
              >
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div class="w-full max-w-xs">
                    <tact-search-field
                      v-model="tokenQuery"
                      size="sm"
                      :placeholder="copy.findToken"
                    />
                  </div>
                  <form
                    class="flex flex-1 flex-wrap items-center justify-end gap-2"
                    @submit.prevent="setToken"
                  >
                    <div class="w-44">
                      <tact-input
                        v-model="tokenEdit"
                        label="CSS custom property"
                        label-position="hidden"
                        placeholder="--ui-*"
                        size="sm"
                      />
                    </div>
                    <div class="w-48">
                      <tact-input
                        v-model="tokenValue"
                        label="CSS value"
                        label-position="hidden"
                        placeholder="var(--ui-primary)"
                        size="sm"
                      />
                    </div>
                    <tact-button
                      size="sm"
                      type="submit"
                      :disabled="!tokenEdit.trim() || !tokenValue.trim()"
                    >
                      {{ copy.setToken }}
                    </tact-button>
                    <tact-button
                      v-if="editor.hasOverride(['tokens', tokenEdit])"
                      variant="outline"
                      color="neutral"
                      size="sm"
                      type="button"
                      @click="editor.reset(['tokens', tokenEdit])"
                    >
                      {{ copy.clearToken }}
                    </tact-button>
                  </form>
                </div>

                <div class="border-border-200 overflow-hidden rounded-lg border">
                  <tact-table>
                    <tact-table-header>
                      <tact-table-row>
                        <tact-table-head>
                          {{ copy.tokens }} ({{ tokenEntries.length }})
                        </tact-table-head>
                        <tact-table-head>Value</tact-table-head>
                        <tact-table-head class="w-24 text-right" />
                      </tact-table-row>
                    </tact-table-header>
                    <tact-table-body>
                      <tact-table-row
                        v-for="[name, value] in tokenEntries"
                        :key="name"
                        class="hover:bg-surface-100/60 cursor-pointer"
                        @click="() => editToken(name, value)"
                      >
                        <tact-table-cell class="font-mono text-xs font-medium text-fg-900">
                          <span class="inline-flex items-center gap-2">
                            <span>{{ name }}</span>
                            <tact-status-badge
                              v-if="editor.hasOverride(['tokens', name])"
                              size="xxs"
                              color="primary"
                              variant="soft"
                              label="custom"
                            />
                          </span>
                        </tact-table-cell>
                        <tact-table-cell class="font-mono text-xs text-fg-600 break-all">
                          {{ value }}
                        </tact-table-cell>
                        <tact-table-cell class="text-right">
                          <tact-button
                            v-if="editor.hasOverride(['tokens', name])"
                            size="xs"
                            color="neutral"
                            variant="ghost"
                            type="button"
                            @click.stop="() => editor.reset(['tokens', name])"
                          >
                            {{ copy.clearToken }}
                          </tact-button>
                        </tact-table-cell>
                      </tact-table-row>
                    </tact-table-body>
                  </tact-table>
                </div>
              </section>
            </div>
          </tact-scroll-block>
          <div
            v-else
            key="canvas"
            class="studio-frames relative"
            :class="{ 'studio-phone': mobile }"
            data-testid="studio-preview"
          >
            <div class="studio-frame">
              <div
                v-if="mobile"
                class="studio-frame-label"
              >
                <span>{{ editor.draft.value.basePreset }}</span>
                <span>390 px · {{ copy[scheme] }}</span>
              </div>
              <studio-preview-frame
                :theme="editor.theme.value"
                :scheme="scheme"
                :scene="iframeScene"
                :inspect="inspect"
                :lang="lang"
                :label="copy.preview"
                :components="editor.components.value"
                :tokens="editor.tokens.value"
                @pick="pick"
                @escape="exitInspect"
              />
            </div>
            <div
              v-if="inspect || pickedComponent"
              class="pointer-events-none absolute right-6 bottom-6 left-6 z-20 flex justify-center"
            >
              <div
                v-if="pickedComponent"
                class="border-border-200 bg-surface shadow-3 pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border px-3.5 py-2 text-xs"
              >
                <span class="text-fg-900 font-semibold">Tact{{ pickedComponent.component }}</span>
                <span class="text-fg-500 font-mono text-[11px] tabular-nums">
                  {{ pickedComponent.width }}×{{ pickedComponent.height }}px · r
                  {{ pickedComponent.radius }} · {{ pickedComponent.fontSize }}
                </span>
                <span class="flex items-center gap-1.5">
                  <span
                    class="border-border-200 size-3.5 rounded-full border"
                    :style="{ background: pickedComponent.background }"
                    :title="pickedComponent.background"
                  />
                  <span
                    class="border-border-200 size-3.5 rounded-full border"
                    :style="{ background: pickedComponent.color }"
                    :title="pickedComponent.color"
                  />
                </span>
                <tact-button
                  size="xs"
                  variant="soft"
                  :prepend-icon="ExternalLink"
                  @click="() => emit('open-component', pickedComponent!.component)"
                >
                  {{ copy.openComponent }}
                </tact-button>
                <tact-button
                  size="xs"
                  variant="ghost"
                  color="neutral"
                  :icon="X"
                  :aria-label="copy.close"
                  @click="exitInspect"
                />
              </div>
              <div
                v-else
                class="border-border-200 bg-surface/95 text-fg-700 shadow-2 pointer-events-auto flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs backdrop-blur-sm"
              >
                <eye class="text-primary size-3.5 shrink-0" />
                <span>{{ copy.inspectHint }}</span>
              </div>
            </div>
          </div>
        </transition>
      </div>
    </div>
    <studio-export
      v-if="openExport"
      v-model:open="openExport"
      :editor="editor"
      :lang="lang"
    />
    <studio-import-dialog
      v-model:open="openImport"
      :lang="lang"
      @import="handlePasteImport"
      @upload-file="importInput?.click()"
    />
    <studio-contrast-dialog
      v-model:open="auditOpen"
      :theme="editor.theme.value"
      :scheme="scheme"
      :report="report"
      :lang="lang"
      @select-issue="selectIssue"
    />
    <tact-dialog
      :model-value="Boolean(upcomingPreset)"
      max-width="max-w-md"
      @update:model-value="
        (open) => {
          if (!open) upcomingPreset = null
        }
      "
    >
      <div class="space-y-5">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <dialog-title class="text-h4 text-fg-900 font-semibold">
              {{ copy.choose }}
            </dialog-title>
            <dialog-description class="text-body-sm text-fg-500 mt-1 leading-relaxed">
              {{ copy.chooseDescription }}
            </dialog-description>
          </div>
          <tact-button
            size="xs"
            variant="ghost"
            color="neutral"
            :icon="X"
            :aria-label="copy.close"
            @click="upcomingPreset = null"
          />
        </div>

        <div
          v-if="upcomingPreset"
          class="border-border-200 bg-surface-50 flex items-center justify-between gap-3 rounded-(--ui-radius-md) border px-3.5 py-3"
        >
          <div class="flex min-w-0 items-center gap-2">
            <span
              class="inline-flex shrink-0 items-center gap-1"
              aria-hidden="true"
            >
              <span
                v-for="(color, index) in currentPresetSwatches"
                :key="index"
                class="border-border-200 size-3 rounded-full border"
                :style="{ background: color }"
              />
            </span>
            <span class="text-body-sm text-fg-700 truncate font-medium capitalize">
              {{ editor.draft.value.basePreset }}
            </span>
          </div>
          <arrow-right
            class="text-fg-500 size-4 shrink-0"
            aria-hidden="true"
          />
          <div class="flex min-w-0 items-center gap-2">
            <span
              class="inline-flex shrink-0 items-center gap-1"
              aria-hidden="true"
            >
              <span
                v-for="(color, index) in upcomingPresetSwatches"
                :key="index"
                class="border-border-200 size-3 rounded-full border"
                :style="{ background: color }"
              />
            </span>
            <span class="text-body-sm text-fg-900 truncate font-semibold capitalize">
              {{ upcomingPreset }}
            </span>
          </div>
        </div>

        <div
          class="border-border-200 flex flex-wrap items-center justify-between gap-2 border-t pt-4"
        >
          <tact-button
            size="sm"
            variant="ghost"
            color="neutral"
            @click="upcomingPreset = null"
          >
            {{ copy.cancel }}
          </tact-button>
          <div class="flex items-center gap-2">
            <tact-button
              size="sm"
              variant="outline"
              color="neutral"
              @click="confirmPreset(false)"
            >
              {{ copy.fresh }}
            </tact-button>
            <tact-button
              size="sm"
              @click="confirmPreset(true)"
            >
              {{ copy.keep }}
            </tact-button>
          </div>
        </div>
      </div>
    </tact-dialog>
    <tact-dialog
      v-model="saving"
      max-width="max-w-md"
    >
      <div class="space-y-5">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <dialog-title class="text-h4 text-fg-900 font-semibold">
              {{ copy.saveTitle }}
            </dialog-title>
            <dialog-description class="text-body-sm text-fg-500 mt-1">
              {{ copy.saved }}
            </dialog-description>
          </div>
          <tact-button
            size="xs"
            variant="ghost"
            color="neutral"
            :icon="X"
            :aria-label="copy.close"
            @click="saving = false"
          />
        </div>
        <form
          class="space-y-4"
          @submit.prevent="saveNamed"
        >
          <tact-input
            v-model="savedName"
            :label="copy.name"
            :placeholder="copy.name"
            size="sm"
            maxlength="40"
          />
          <div class="border-border-200 flex items-center justify-end gap-2 border-t pt-4">
            <tact-button
              type="button"
              size="sm"
              variant="ghost"
              color="neutral"
              @click="saving = false"
            >
              {{ copy.cancel }}
            </tact-button>
            <tact-button
              type="submit"
              size="sm"
              :disabled="!savedName.trim()"
            >
              {{ copy.save }}
            </tact-button>
          </div>
        </form>
        <div
          v-if="savedThemes.length"
          class="border-border-200 space-y-2 border-t pt-4"
        >
          <p class="text-body-sm text-fg-500 font-medium">
            {{ copy.savedThemes }}
          </p>
          <div class="space-y-1.5">
            <div
              v-for="item in savedThemes"
              :key="item.name"
              class="border-border-200 bg-surface-50 flex items-center justify-between gap-2 rounded-(--ui-radius-md) border px-3 py-2"
            >
              <span class="text-body-sm text-fg-900 truncate font-medium">{{ item.name }}</span>
              <div class="flex shrink-0 items-center gap-1">
                <tact-button
                  type="button"
                  size="xs"
                  variant="ghost"
                  color="neutral"
                  @click="handleLoadSavedByName(item.name)"
                >
                  {{ copy.load }}
                </tact-button>
                <tact-button
                  type="button"
                  size="xs"
                  variant="ghost"
                  color="neutral"
                  :icon="Trash2"
                  :aria-label="copy.remove"
                  :title="copy.remove"
                  @click="removeSaved(item.name)"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </tact-dialog>
  </section>
</template>

<style scoped>
.studio {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: calc(100dvh - 3.5rem);
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: var(--ui-fg-900);
  background: var(--ui-surface);
  transition: height 280ms cubic-bezier(0.22, 1, 0.36, 1);
}
.studio.studio-is-fullscreen {
  height: 100dvh;
}
.studio-workspace {
  flex: 1 1 0;
  min-height: 0;
  display: grid;
  grid-template-columns: 20rem minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  align-items: stretch;
  background: var(--ui-surface);
  transition: grid-template-columns 280ms cubic-bezier(0.22, 1, 0.36, 1);
}
.studio-is-fullscreen .studio-workspace {
  grid-template-columns: 0px minmax(0, 1fr);
}
.studio-settings {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-right: 1px solid var(--ui-border-200);
  background: var(--ui-surface);
  transition:
    opacity 200ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 200ms cubic-bezier(0.22, 1, 0.36, 1);
}
.studio-is-fullscreen .studio-settings {
  opacity: 0;
  border-right-color: transparent;
  pointer-events: none;
}
.studio-stage {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--ui-surface);
}
.studio-action-bar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 3.25rem;
  padding: 8px 12px;
  border-bottom: 1px solid var(--ui-border-200);
  background: var(--ui-surface);
}
.studio-action-left {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 6px;
}
.studio-picker-enter-active,
.studio-picker-leave-active {
  transition:
    opacity var(--ui-dur, 200ms) var(--ui-ease, cubic-bezier(0.22, 1, 0.36, 1)),
    transform var(--ui-dur, 200ms) var(--ui-ease, cubic-bezier(0.22, 1, 0.36, 1));
}
.studio-picker-enter-from,
.studio-picker-leave-to {
  opacity: 0;
  transform: translateX(-8px);
}
.studio-scene-enter-active,
.studio-scene-leave-active {
  transition:
    opacity var(--ui-dur-fast, 160ms) var(--ui-ease, cubic-bezier(0.22, 1, 0.36, 1)),
    transform var(--ui-dur-fast, 160ms) var(--ui-ease, cubic-bezier(0.22, 1, 0.36, 1));
}
.studio-scene-enter-from,
.studio-scene-leave-to {
  opacity: 0;
  transform: translateY(4px);
}
@media (prefers-reduced-motion: reduce) {
  .studio-scene-enter-active,
  .studio-scene-leave-active {
    transition: none;
  }
}
.studio-action-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.studio-sub-bar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 3.25rem;
  padding: 8px 12px;
  border-bottom: 1px solid var(--ui-border-200);
  background: var(--ui-surface);
}
.studio-scenes {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.studio-actions,
.studio-tools {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}
.studio-sep {
  width: 1px;
  height: 16px;
  background: var(--ui-border-200);
  margin: 0 4px;
}
.studio-audit-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: var(--ui-warning);
  margin-inline-end: 6px;
}
.studio-audit-dot[data-clean="true"] {
  background: var(--ui-success);
}
.studio-frames {
  flex: 1 1 0;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  overflow: hidden;
  background: var(--ui-bg);
}
.studio-frames.studio-phone {
  padding: 12px;
  overflow: auto;
}
.studio-frame {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  isolation: isolate;
  background: transparent;
}
.studio-phone .studio-frame {
  width: 100%;
  max-width: 390px;
  justify-self: center;
  border: 1px solid var(--ui-border-200);
  border-radius: var(--ui-radius-xl, var(--ui-radius-lg));
  box-shadow: var(--ui-shadow-1);
}
.studio-frame-label {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  text-transform: capitalize;
  padding: 6px 12px;
  color: var(--ui-fg-600);
  font-size: 0.72rem;
  font-weight: 500;
  border-bottom: 1px solid var(--ui-border-200);
  background: var(--ui-surface);
}
.studio-frame :deep(iframe) {
  flex: 1 1 0;
  display: block;
  width: 100%;
  height: 0;
  min-height: 0;
}
.studio-phone .studio-frame :deep(iframe) {
  border-bottom-left-radius: calc(var(--ui-radius-xl, var(--ui-radius-lg)) - 1px);
  border-bottom-right-radius: calc(var(--ui-radius-xl, var(--ui-radius-lg)) - 1px);
}
.studio-mobile-tabs {
  display: none;
}
.studio button:focus-visible,
.studio-divider:focus-visible {
  outline: 2px solid var(--ui-focus-ring, var(--ui-primary));
  outline-offset: 2px;
}
@media (max-width: 959px) {
  .studio-workspace {
    display: flex;
    flex-direction: column;
  }
  .studio-divider {
    display: none;
  }
  .studio-stack-pane {
    flex: 1 1 0;
    min-height: 0;
  }
  .studio-stage.studio-pane-hidden,
  .studio-settings.studio-pane-hidden {
    display: none;
  }
  .studio-mobile-tabs {
    flex: 0 0 auto;
    display: flex;
    gap: 4px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--ui-border-200);
    background: var(--ui-surface);
  }
  .studio-action-bar,
  .studio-sub-bar {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .studio-action-bar::-webkit-scrollbar,
  .studio-sub-bar::-webkit-scrollbar {
    display: none;
  }
  .studio-action-left:empty {
    display: none;
  }
  .studio-action-right,
  .studio-actions,
  .studio-scenes,
  .studio-tools {
    flex-wrap: nowrap;
    flex-shrink: 0;
  }
}
</style>
