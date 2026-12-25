<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from "vue"
import { DialogDescription, DialogTitle } from "reka-ui"
import {
  Bookmark,
  Check,
  Download,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Smartphone,
  Upload
} from "@lucide/vue"
import {
  AppKitProvider,
  auditUiTheme,
  fontPresets,
  isUiThemeOptions,
  resolveUiTheme,
  UiAnimatedNumber,
  UiButton,
  UiCard,
  UiDialog,
  UiDropdown,
  type UiDropdownItem,
  UiInput,
  type UiPreset,
  uiPresets,
  UiReveal,
  UiSelect,
  UiTabStrip,
  type UiTheme,
  useToast
} from "../../../src"
import ThemeInspector from "../components/ThemeInspector.vue"
import ThemeSample from "../components/ThemeSample.vue"
import { usePlaygroundI18n } from "../i18n"
import { THEME_TABS, type ThemeTab } from "../navigation"
import { optionsFor } from "../options"

const OklchScalesCard = defineAsyncComponent(() => import("../components/OklchScalesCard.vue"))
const ThemeExportDialog = defineAsyncComponent(() => import("../components/ThemeExportDialog.vue"))

interface SavedThemeEntry {
  name: string
  theme: UiTheme
}

const Foundations = defineAsyncComponent(() => import("./Foundations.vue"))

const STORAGE_KEY = "pure-ui:builder:v1"
const AXES = {
  neutral: ["gray", "zinc", "slate", "stone", "sand"],
  density: ["compact", "normal", "comfortable"],
  radius: ["none", "sm", "md", "lg", "xl", "full"],
  elevation: ["flat", "subtle", "raised"]
} as const

const isValidSaved = (entry: SavedThemeEntry) =>
  typeof entry?.name === "string" && isUiThemeOptions(entry.theme)

const props = defineProps<{ dark: boolean }>()
const emit = defineEmits<{
  "apply-site-theme": [theme: UiTheme]
  "reset-site-theme": []
}>()
const theme = defineModel<UiTheme>({ required: true })
const activeTab = defineModel<ThemeTab>("tab", { default: "overview" })
const toast = useToast()
const { t, kitLocale } = usePlaygroundI18n()

const view = ref<"single" | "both" | "compare">("single")
const mobile = ref(false)
const inspectorOpen = ref(typeof window === "undefined" ? true : window.innerWidth >= 1024)
const comparePreset = ref<UiPreset>("minimal")
const compareSnapshot = ref<UiTheme | null>(null)
const saved = ref<SavedThemeEntry[]>([])

const auditReport = computed(() => auditUiTheme(theme.value))

const exportOpen = ref(false)
const saveOpen = ref(false)
const saveName = ref("")
const motionReplay = ref(0)
const fileInput = ref<HTMLInputElement>()

const compareTheme = computed(
  () => compareSnapshot.value ?? resolveUiTheme({ preset: comparePreset.value })
)

const compareLabel = computed(() =>
  compareSnapshot.value ? compareSnapshot.value.preset : comparePreset.value
)

const moreActions = computed<UiDropdownItem[]>(() => [
  { value: "import", label: t.value.themes.actions.import, icon: Upload },
  { value: "shuffle", label: t.value.themes.actions.shuffle, icon: Shuffle },
  { value: "reset", label: t.value.themes.actions.reset, icon: RotateCcw, separatorBefore: true },
  { value: "reset-site", label: t.value.themes.actions.resetSiteTheme, icon: RotateCcw }
])

const tabIssueCount = (tab: ThemeTab) => {
  const issues = auditReport.value.issues
  if (tab === "colors") return issues.filter((i) => i.category === "contrast").length
  if (tab === "typography") return issues.filter((i) => i.category === "typography").length
  if (tab === "surfaces")
    return issues.filter((i) => i.category === "surface" || i.category === "radius").length
  return 0
}

const themeTabOptions = computed(() =>
  THEME_TABS.map((tab) => {
    const count = tabIssueCount(tab.value)
    const label = t.value.themes.tabs[tab.value]
    return { value: tab.value, label: count ? `${label} · ${count}` : label }
  })
)

const persistSaved = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved.value))
  } catch {
    toast.warning("Storage unavailable — saved for this tab only")
  }
}

const handleSelectPreset = (preset: UiPreset) => {
  theme.value = resolveUiTheme({ preset })
}

const handleSaveTheme = () => {
  const label = saveName.value.trim()
  if (!label) return
  saved.value = [
    ...saved.value.filter((item) => item.name !== label),
    { name: label, theme: resolveUiTheme(theme.value) }
  ]
  persistSaved()
  saveName.value = ""
  saveOpen.value = false
  toast.success(`Saved "${label}"`)
}

const handleLoadSaved = (entry: SavedThemeEntry) => {
  theme.value = resolveUiTheme(entry.theme)
  toast.info(`Loaded "${entry.name}"`)
}

const handleCompareSaved = (entry: SavedThemeEntry) => {
  compareSnapshot.value = resolveUiTheme(entry.theme)
  view.value = "compare"
}

const handleRemoveSaved = (entry: SavedThemeEntry) => {
  saved.value = saved.value.filter((item) => item !== entry)
  persistSaved()
}

const handleSelectComparePreset = (value: string) => {
  compareSnapshot.value = null
  comparePreset.value = value as UiPreset
}

const pick = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)]

const handleApplyToSite = () => {
  emit("apply-site-theme", resolveUiTheme(theme.value))
  toast.success(t.value.themes.actions.siteThemeApplied)
}

const handleMoreAction = (value: string) => {
  if (value === "import") {
    fileInput.value?.click()
    return
  }
  if (value === "shuffle") {
    const preset = pick(Object.keys(uiPresets) as UiPreset[])
    theme.value = resolveUiTheme({
      preset,
      neutral: pick(AXES.neutral),
      radius: pick(AXES.radius.slice(1, -1)),
      density: pick(AXES.density),
      accent: pick(["#126a61", "#4f46e5", "#c33b54", "#0e688c", "#9d4e13", "#8a38b5", "#435b2c"])
    })
    return
  }
  if (value === "reset") {
    handleSelectPreset(theme.value.preset)
    toast.info(`Reset ${theme.value.preset} preset`)
    return
  }
  if (value === "reset-site") {
    emit("reset-site-theme")
    toast.info(t.value.themes.actions.siteThemeReset)
  }
}

const handleImportFile = async () => {
  const file = fileInput.value?.files?.[0]
  if (!file) return
  try {
    if (file.size > 65536) throw new Error()
    const raw = (await file.text()).trim()
    const match = raw.match(/export default defineUiKitConfig\(([\s\S]+)\)\s*;?$/)
    const data = JSON.parse(match?.[1] ?? raw)
    if (!isValidSaved({ name: "Imported", theme: data })) throw new Error()
    theme.value = resolveUiTheme(data)
    toast.success("Theme imported")
  } catch {
    toast.error("Invalid JSON or ui.config.ts file")
  } finally {
    if (fileInput.value) fileInput.value.value = ""
  }
}

onMounted(() => {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")
    if (Array.isArray(data))
      saved.value = data
        .filter(isValidSaved)
        .map((entry: SavedThemeEntry) => ({ ...entry, theme: resolveUiTheme(entry.theme) }))
  } catch {
    // ignore malformed storage
  }
})
</script>

<template>
  <div class="space-y-6">
    <div class="border-border-100 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
      <div class="flex flex-wrap items-center gap-3">
        <h1 class="text-h2 text-fg-900 font-semibold">{{ t.themes.title }}</h1>
        <span
          class="border-border-200 bg-surface-50 text-fg-500 rounded-md border px-2 py-0.5 font-mono text-xs capitalize"
        >
          {{ theme.preset }}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <input
          ref="fileInput"
          hidden
          type="file"
          accept=".json,.ts"
          @change="handleImportFile"
        />
        <ui-button
          size="sm"
          variant="soft"
          :prepend-icon="Check"
          @click="handleApplyToSite"
        >
          {{ t.themes.actions.applyToSite }}
        </ui-button>
        <ui-button
          size="sm"
          variant="outline"
          :prepend-icon="Bookmark"
          @click="saveOpen = true"
        >
          {{ t.themes.actions.save }}
        </ui-button>
        <ui-button
          size="sm"
          :prepend-icon="Download"
          @click="exportOpen = true"
        >
          {{ t.themes.actions.export }}
        </ui-button>
        <ui-dropdown
          size="sm"
          :items="moreActions"
          @select="handleMoreAction"
        />
      </div>
    </div>

    <div class="min-w-0 overflow-x-auto">
      <ui-tab-strip
        v-model="activeTab"
        rounded="md"
        :options="themeTabOptions"
      />
    </div>

    <foundations
      v-if="activeTab === 'tokens'"
      :matrix="false"
      :theme="theme"
    />

    <div
      v-else
      class="grid items-start gap-6"
      :class="inspectorOpen ? 'lg:grid-cols-[340px_minmax(0,1fr)]' : 'grid-cols-1'"
    >
      <theme-inspector
        v-if="inspectorOpen"
        v-model="theme"
        :tab="activeTab"
        :saved="saved"
        :issues="auditReport.issues"
        @select-preset="handleSelectPreset"
        @load-saved="handleLoadSaved"
        @compare-saved="handleCompareSaved"
        @remove-saved="handleRemoveSaved"
      />

      <div class="min-w-0 space-y-6">
        <oklch-scales-card
          v-if="activeTab === 'colors'"
          :theme="theme"
          :dark="props.dark"
        />

        <app-kit-provider
          v-else-if="activeTab === 'typography'"
          v-bind="theme"
          :locale="kitLocale"
          :scheme="props.dark ? 'dark' : 'light'"
        >
          <ui-card class="space-y-4">
            <p class="text-fg-500 font-mono text-xs">
              {{ fontPresets[theme.typography.preset].join(" / ") }}
            </p>
            <h2 class="text-h1 text-fg-900">The art of everyday design</h2>
            <h3 class="text-h3 text-fg-900">Лёгкость в деталях</h3>
            <p class="text-body text-fg-700">
              A family of shapes, weights and spaces. Сравните заголовок, основной текст и подписи в
              одном интерфейсе.
            </p>
            <div class="border-border-100 text-h4 text-fg-900 border-t pt-4 tabular-nums">
              0123456789 · $12,490.85
            </div>
            <p class="text-body-sm text-fg-500 tabular-nums">Aa Bb Cc · Аа Бб Вв · 09:41 AM</p>
          </ui-card>
        </app-kit-provider>

        <app-kit-provider
          v-else-if="activeTab === 'motion'"
          v-bind="theme"
          :locale="kitLocale"
          :scheme="props.dark ? 'dark' : 'light'"
        >
          <ui-card class="space-y-4">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-h5 text-fg-900 font-semibold">{{ t.themes.stage.entranceTitle }}</h2>
              <ui-button
                size="xs"
                variant="ghost"
                :prepend-icon="RefreshCw"
                @click="motionReplay++"
              >
                {{ t.themes.actions.replay }}
              </ui-button>
            </div>
            <ui-reveal :key="motionReplay">
              <p class="text-fg-500 text-xs">{{ t.themes.stage.monthlyUsers }}</p>
              <p class="text-h1 text-fg-900 mt-1 tabular-nums">
                <ui-animated-number :value="12480 + motionReplay * 235" />
              </p>
            </ui-reveal>
          </ui-card>
        </app-kit-provider>

        <ui-card class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <ui-button
                size="sm"
                color="neutral"
                :variant="inspectorOpen ? 'ghost' : 'soft'"
                :icon="inspectorOpen ? PanelLeftClose : PanelLeftOpen"
                :title="t.themes.stage.toggleInspector"
                :aria-label="t.themes.stage.toggleInspector"
                class="hidden lg:inline-flex"
                @click="inspectorOpen = !inspectorOpen"
              />
              <ui-tab-strip
                v-model="view"
                rounded="sm"
                :options="[
                  { value: 'single', label: t.themes.stage.single },
                  { value: 'both', label: t.themes.stage.lightDark },
                  { value: 'compare', label: t.themes.stage.compare }
                ]"
              />
              <ui-button
                size="sm"
                color="neutral"
                :variant="mobile ? 'soft' : 'ghost'"
                :aria-pressed="mobile"
                :icon="Smartphone"
                :title="t.themes.stage.mobileViewport"
                :aria-label="t.themes.stage.mobileViewport"
                @click="mobile = !mobile"
              />
            </div>

            <div
              v-if="view === 'compare'"
              class="flex items-center gap-2"
            >
              <span class="text-fg-500 text-xs">{{ t.themes.stage.compareAgainst }}</span>
              <ui-select
                size="sm"
                :label="t.themes.stage.compareAgainst"
                hide-label
                width="w-36"
                :model-value="comparePreset"
                :options="optionsFor(Object.keys(uiPresets))"
                @update:model-value="handleSelectComparePreset"
              />
            </div>
          </div>

          <div
            v-if="mobile"
            class="border-border-200 bg-surface-100/70 flex flex-wrap items-start justify-center gap-6 rounded-xl border p-4 sm:p-6"
          >
            <theme-sample
              :theme="theme"
              :dark="view === 'compare' ? props.dark : false"
              :mobile="true"
            />
            <theme-sample
              :theme="view === 'compare' ? compareTheme : theme"
              :label="view === 'compare' ? compareLabel : undefined"
              :dark="view === 'compare' ? props.dark : true"
              :mobile="true"
            />
          </div>

          <div
            v-else
            class="grid grid-cols-1 gap-4"
          >
            <theme-sample
              :theme="theme"
              :dark="view === 'both' ? false : props.dark"
              :mobile="false"
            />
            <theme-sample
              v-if="view !== 'single'"
              :theme="view === 'compare' ? compareTheme : theme"
              :label="view === 'compare' ? compareLabel : undefined"
              :dark="view === 'both' || props.dark"
              :mobile="false"
            />
          </div>
        </ui-card>
      </div>
    </div>

    <theme-export-dialog
      v-if="exportOpen"
      v-model="exportOpen"
      :theme="theme"
    />

    <ui-dialog
      v-model="saveOpen"
      max-width="max-w-sm"
    >
      <div class="space-y-4">
        <div>
          <dialog-title class="text-h4 text-fg-900 font-semibold">
            {{ t.themes.saveDialog.title }}
          </dialog-title>
          <dialog-description class="text-body-sm text-fg-500 mt-0.5">
            {{ t.themes.saveDialog.description }}
          </dialog-description>
        </div>
        <ui-input
          v-model="saveName"
          :label="t.themes.saveDialog.name"
          maxlength="40"
          :placeholder="t.themes.saveDialog.placeholder"
          @keydown.enter="handleSaveTheme"
        />
        <div class="flex justify-end gap-2">
          <ui-button
            size="sm"
            variant="ghost"
            @click="saveOpen = false"
          >
            {{ t.themes.actions.cancel }}
          </ui-button>
          <ui-button
            size="sm"
            :disabled="!saveName.trim()"
            @click="handleSaveTheme"
          >
            {{ t.themes.actions.save }}
          </ui-button>
        </div>
      </div>
    </ui-dialog>
  </div>
</template>
