<script setup lang="ts">
import { computed, ref } from "vue"
import { Copy, Download, ExternalLink, Lock, SlidersHorizontal } from "@lucide/vue"
import { recipes, selectedRecipes } from "../../../../figma/recipes"
import {
  type TabStripOption,
  TactAlert,
  TactButton,
  TactCheckbox,
  TactPopover,
  TactScrollBlock,
  TactSearchField,
  TactStatusBadge,
  TactSwitch,
  TactTabStrip,
  type UiPreset,
  useToast
} from "../../../../src"
import { type PlaygroundLang, usePlaygroundI18n } from "../../i18n"
import type { CuratedTheme } from "../../themeStudio/curatedThemes"
import type { useThemeStudioDraft } from "../../themeStudio/draft"
import {
  allFigmaComponents,
  buildFigmaKitJson,
  buildFigmaPlan,
  componentGroupMap,
  countVariants,
  FIGMA_PACKS,
  type FigmaFileOptions,
  formatVariantsLabel,
  isFigmaComponentUnlocked,
  isFigmaGroupUnlocked,
  isFigmaPackUnlocked,
  orderedGroups,
  resolveDependencies,
  triggerJsonDownload,
  unlockedFigmaComponents
} from "../../themeStudio/figmaCatalog"
import ThemePresetBar from "../ThemePresetBar.vue"
import StudioFigmaInspector from "./StudioFigmaInspector.vue"

const FIGMA_PLUGIN_URL = "https://www.figma.com/community/plugin/1719113350022940889"

const COPY = {
  en: {
    search: "Search components",
    clear: "Clear",
    all: "All components",
    presets: "Presets",
    categories: "Categories",
    settings: "File settings",
    plugin: "Figma plugin",
    pluginHintBefore: "Open ",
    pluginHintAfter: " in Figma and import the JSON file or paste the copied configuration.",
    colorMode: "Color mode",
    pages: "Pages by category",
    examples: "Instances",
    documentation: "Descriptions",
    foundations: "Foundations",
    copy: "Copy",
    download: "Download",
    preparing: "Preparing…",
    copied: "Configuration copied for TactUI Kit",
    copiedSingle: "Component copied for TactUI Kit",
    unavailable: "Clipboard unavailable. Download the JSON file instead.",
    configure: "Configure",
    selectGroup: "Select all",
    clearGroup: "Clear",
    noMatches: "No components match your filter.",
    dep: "dep",
    custom: "custom",
    soon: "Coming soon"
  },
  ru: {
    search: "Поиск компонентов",
    clear: "Сбросить",
    all: "Все компоненты",
    presets: "Наборы",
    categories: "Категории",
    settings: "Параметры файла",
    plugin: "Плагин Figma",
    pluginHintBefore: "Откройте плагин ",
    pluginHintAfter: " в Figma и загрузите JSON-файл или вставьте скопированную конфигурацию.",
    colorMode: "Цветовая схема",
    pages: "Страницы по группам",
    examples: "Примеры",
    documentation: "Описания",
    foundations: "Палитра и шрифты",
    copy: "Копировать",
    download: "Скачать",
    preparing: "Подготовка…",
    copied: "Конфигурация скопирована для TactUI Kit",
    copiedSingle: "Компонент скопирован для TactUI Kit",
    unavailable: "Буфер обмена недоступен. Скачайте JSON-файл.",
    configure: "Настроить",
    selectGroup: "Выбрать все",
    clearGroup: "Снять",
    noMatches: "Компоненты не найдены.",
    dep: "зав.",
    custom: "настроен",
    soon: "Скоро"
  }
} as const

const props = withDefaults(
  defineProps<{
    editor: ReturnType<typeof useThemeStudioDraft>
    lang?: PlaygroundLang
    activeCuratedId?: string
    liveSiteTheme?: boolean
  }>(),
  {
    lang: undefined,
    activeCuratedId: "",
    liveSiteTheme: true
  }
)

const emit = defineEmits<{
  "select-preset": [preset: UiPreset]
  "select-curated": [theme: CuratedTheme]
  "update:live-site-theme": [value: boolean]
  "apply-site-theme": []
  "reset-site-theme": []
}>()

const { lang: preferredLanguage, t } = usePlaygroundI18n()
const toast = useToast()

const selected = ref<string[]>([...unlockedFigmaComponents])
const query = ref("")
const activeCategory = ref("Inputs")
const inspected = ref<string | null>(null)
const inspectorOpen = ref(false)
const settingsOpen = ref(false)
const exportError = ref("")
const progress = ref<number | null>(null)
const componentAxes = ref<Record<string, Record<string, string[]>>>({})

const fileOptions = ref<FigmaFileOptions>({
  mode: "Both",
  pages: false,
  examples: true,
  foundations: true,
  documentation: true
})

const ru = computed(() => (props.lang ?? preferredLanguage.value) === "ru")
const label = computed(() => COPY[ru.value ? "ru" : "en"])
const theme = computed(() => props.editor.theme.value)
const draft = computed(() => props.editor.draft.value)
const descriptions = computed(() => t.value.componentDescriptions as Record<string, string>)

const selectedSet = computed(() => new Set(selected.value))
const required = computed(() => resolveDependencies(selected.value))
const requiredSet = computed(() => new Set(required.value))
const included = computed(() => new Set([...selected.value, ...required.value]))
const isBusy = computed(() => progress.value !== null)

const plan = computed(() =>
  buildFigmaPlan(selected.value, fileOptions.value, descriptions.value, componentAxes.value)
)

const totalVariants = computed(() => countVariants(included.value, plan.value))

const activePack = computed(() => {
  const cur = selectedSet.value
  for (const [key, names] of Object.entries(FIGMA_PACKS)) {
    if (names.length === cur.size && names.every((n) => cur.has(n))) return key
  }
  return ""
})

const packList = Object.keys(FIGMA_PACKS)

const modeOptions = computed<TabStripOption[]>(() => [
  { value: "Light", label: ru.value ? "Светлая" : "Light" },
  { value: "Dark", label: ru.value ? "Тёмная" : "Dark" },
  { value: "Both", label: ru.value ? "Обе" : "Both" }
])

const categoryList = computed(() =>
  orderedGroups.map((group) => {
    const unlocked = isFigmaGroupUnlocked(group)
    const members = allFigmaComponents.filter(
      (n) => (componentGroupMap.get(n) ?? "Utilities") === group
    )
    const count = members.filter((n) => selectedSet.value.has(n)).length
    return { group, count, total: members.length, unlocked }
  })
)

const visibleGroups = computed(() => {
  const q = query.value.trim().toLowerCase()
  return orderedGroups
    .filter(
      (g) =>
        isFigmaGroupUnlocked(g) &&
        (Boolean(q) || activeCategory.value === "ALL" || g === activeCategory.value)
    )
    .map((group) => ({
      group,
      names: allFigmaComponents.filter((n) => {
        if ((componentGroupMap.get(n) ?? "Utilities") !== group) return false
        if (!q) return true
        const desc = (descriptions.value["Tact" + n] ?? "").toLowerCase()
        return (n + " " + group + " " + desc).toLowerCase().includes(q)
      })
    }))
    .filter((g) => g.names.length > 0)
})

const itemVariantCount = (name: string) =>
  recipes[name] ? selectedRecipes(name, plan.value).length : 1

const isCustomized = (name: string) =>
  Boolean(componentAxes.value[name] && Object.keys(componentAxes.value[name]).length)

const handlePackSelect = (packKey: string) => {
  if (!isFigmaPackUnlocked(packKey)) return
  const names = FIGMA_PACKS[packKey]
  if (!names) return
  selected.value = [...names]
  query.value = ""
  activeCategory.value = "Inputs"
}

const handleClear = () => {
  selected.value = []
}

const handleToggleItem = (name: string, checked: boolean) => {
  if (!isFigmaComponentUnlocked(name)) return
  const next = new Set(selected.value)
  if (checked) next.add(name)
  else next.delete(name)
  selected.value = [...next]
}

const handleToggleGroup = (names: string[]) => {
  const allowed = names.filter(isFigmaComponentUnlocked)
  if (!allowed.length) return
  const next = new Set(selected.value)
  const remove = allowed.every((n) => next.has(n))
  for (const n of allowed) {
    if (remove) next.delete(n)
    else next.add(n)
  }
  selected.value = [...next]
}

const handleOpenInspector = (name: string) => {
  inspected.value = name
  inspectorOpen.value = true
}

const handleModeChange = (val: string) => {
  if (val === "Light" || val === "Dark" || val === "Both") fileOptions.value.mode = val
}

const handleUpdateAxis = (name: string, axis: string, values: string[]) => {
  componentAxes.value = {
    ...componentAxes.value,
    [name]: {
      ...(componentAxes.value[name] ?? {}),
      [axis]: values
    }
  }
}

const handleResetAxes = (name: string) => {
  const next = { ...componentAxes.value }
  delete next[name]
  componentAxes.value = next
}

const runExport = async (targetNames: readonly string[], clipboard: boolean, filename: string) => {
  if (isBusy.value || !targetNames.length) return
  exportError.value = ""
  progress.value = 0
  try {
    const targetPlan =
      targetNames === selected.value
        ? plan.value
        : buildFigmaPlan(targetNames, fileOptions.value, descriptions.value, componentAxes.value)
    const json = await buildFigmaKitJson(
      targetPlan,
      theme.value,
      draft.value.overrides.tokens,
      (n) => (progress.value = n)
    )
    if (clipboard) {
      try {
        await navigator.clipboard.writeText(json)
        toast.success(targetNames.length === 1 ? label.value.copiedSingle : label.value.copied)
      } catch {
        toast.info(label.value.unavailable)
      }
      return
    }
    triggerJsonDownload(json, filename)
  } catch (error) {
    exportError.value = error instanceof Error ? error.message : String(error)
  } finally {
    progress.value = null
  }
}

const handleCopyKit = () => {
  void runExport(selected.value, true, "tact-figma.json")
}

const handleDownloadKit = () => {
  void runExport(selected.value, false, "tact-figma.json")
}

const handleExportSingle = (name: string, clipboard: boolean) => {
  void runExport([name], clipboard, `tact-figma-${name.toLowerCase()}.json`)
}
</script>

<template>
  <div
    class="bg-background flex min-h-0 flex-1 overflow-hidden"
    data-testid="studio-figma-workspace"
  >
    <aside
      class="border-border-200 bg-surface hidden w-80 shrink-0 flex-col border-r md:flex"
      :aria-label="label.categories"
    >
      <theme-preset-bar
        :model-value="theme.preset"
        :active-curated-id="props.activeCuratedId"
        :live-site-theme="props.liveSiteTheme"
        @select="(preset) => emit('select-preset', preset)"
        @select-curated="(entry) => emit('select-curated', entry)"
        @update:live-site-theme="(value) => emit('update:live-site-theme', value)"
        @apply-site-theme="() => emit('apply-site-theme')"
        @reset-site-theme="() => emit('reset-site-theme')"
      />
      <tact-scroll-block
        class="bg-surface min-h-0 flex-1"
        type="hover"
      >
        <div class="space-y-4 p-3">
          <div class="space-y-1">
            <div class="flex items-center justify-between px-2 py-1">
              <span class="text-fg-500 text-[11px] font-semibold">
                {{ label.presets }}
              </span>
              <button
                type="button"
                class="text-fg-500 hover:text-fg-900 focus-visible:ring-primary rounded-xs text-[11px] disabled:opacity-40 focus-visible:ring-2 focus-visible:outline-none"
                :disabled="!selected.length"
                @click="handleClear"
              >
                {{ label.clear }}
              </button>
            </div>
            <button
              v-for="pack in packList"
              :key="pack"
              type="button"
              class="focus-visible:ring-primary flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none"
              :class="
                !isFigmaPackUnlocked(pack)
                  ? 'text-fg-500 cursor-not-allowed opacity-55'
                  : activePack === pack
                    ? 'bg-primary/10 text-primary-ink font-medium'
                    : 'text-fg-700 hover:bg-surface-100'
              "
              :disabled="!isFigmaPackUnlocked(pack)"
              :title="!isFigmaPackUnlocked(pack) ? label.soon : undefined"
              @click="() => handlePackSelect(pack)"
            >
              <span>{{ pack }}</span>
              <lock
                v-if="!isFigmaPackUnlocked(pack)"
                class="text-fg-500 size-3.5 shrink-0"
                aria-hidden="true"
              />
              <span
                v-else
                class="text-fg-500 tabular-nums"
              >
                {{ FIGMA_PACKS[pack].length }}
              </span>
            </button>
          </div>

          <div class="border-border-100 space-y-1 border-t pt-3">
            <span class="text-fg-500 block px-2 py-1 text-[11px] font-semibold">
              {{ label.categories }}
            </span>
            <button
              type="button"
              class="focus-visible:ring-primary flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none"
              :class="
                activeCategory === 'ALL'
                  ? 'bg-surface-200/80 text-fg-900 font-medium'
                  : 'text-fg-700 hover:bg-surface-100'
              "
              @click="activeCategory = 'ALL'"
            >
              <span class="truncate">{{ label.all }}</span>
              <span class="text-fg-500 tabular-nums">
                {{ selected.length }}/{{ unlockedFigmaComponents.length }}
              </span>
            </button>
            <button
              v-for="item in categoryList"
              :key="item.group"
              type="button"
              class="focus-visible:ring-primary flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none"
              :class="
                !item.unlocked
                  ? 'text-fg-500 cursor-not-allowed opacity-55'
                  : activeCategory === item.group
                    ? 'bg-surface-200/80 text-fg-900 font-medium'
                    : 'text-fg-700 hover:bg-surface-100'
              "
              :disabled="!item.unlocked"
              :title="!item.unlocked ? label.soon : undefined"
              @click="item.unlocked && (activeCategory = item.group)"
            >
              <span class="truncate">{{ item.group }}</span>
              <lock
                v-if="!item.unlocked"
                class="text-fg-500 size-3.5 shrink-0"
                aria-hidden="true"
              />
              <span
                v-else
                class="shrink-0 tabular-nums"
                :class="item.count > 0 ? 'text-primary-ink' : 'text-fg-500'"
              >
                {{ item.count }}/{{ item.total }}
              </span>
            </button>
          </div>
        </div>
      </tact-scroll-block>
    </aside>

    <div class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <div
        class="border-border-200 bg-surface flex min-h-13 shrink-0 flex-wrap items-center justify-between gap-3 border-b px-4 py-2"
      >
        <div class="flex min-w-0 items-center gap-3">
          <div class="w-56 shrink-0">
            <tact-search-field
              v-model="query"
              size="sm"
              :placeholder="label.search"
            />
          </div>
          <span
            role="status"
            class="text-fg-500 hidden text-xs tabular-nums sm:inline"
          >
            {{ selected.length }} / {{ unlockedFigmaComponents.length }} ·
            {{ formatVariantsLabel(totalVariants, ru) }}
          </span>
        </div>

        <div class="flex items-center gap-2">
          <tact-button
            size="sm"
            variant="ghost"
            color="neutral"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="studio-figma-plugin-link"
            :href="FIGMA_PLUGIN_URL"
            :append-icon="ExternalLink"
          >
            {{ label.plugin }}
          </tact-button>

          <tact-popover
            v-model:open="settingsOpen"
            align="end"
            width="w-80"
          >
            <template #trigger>
              <tact-button
                size="sm"
                variant="ghost"
                color="neutral"
                :prepend-icon="SlidersHorizontal"
              >
                {{ label.settings }}
              </tact-button>
            </template>
            <div class="flex flex-col gap-4 p-2.5">
              <p class="text-fg-500 text-xs leading-relaxed">
                {{ label.pluginHintBefore }}
                <a
                  class="text-primary-ink font-medium underline underline-offset-2"
                  target="_blank"
                  rel="noopener noreferrer"
                  :href="FIGMA_PLUGIN_URL"
                >
                  TactUI Kit
                </a>
                {{ label.pluginHintAfter }}
              </p>
              <div class="flex flex-col gap-1.5">
                <span class="text-fg-900 text-xs font-semibold">
                  {{ label.colorMode }}
                </span>
                <tact-tab-strip
                  variant="segmented"
                  size="sm"
                  full-width
                  :aria-label="label.colorMode"
                  :model-value="fileOptions.mode"
                  :options="modeOptions"
                  @update:model-value="handleModeChange"
                />
              </div>
              <div class="border-border-100 flex flex-col gap-3 border-t pt-3">
                <tact-switch
                  v-model="fileOptions.pages"
                  :label="label.pages"
                />
                <tact-switch
                  v-model="fileOptions.examples"
                  :label="label.examples"
                />
                <tact-switch
                  v-model="fileOptions.documentation"
                  :label="label.documentation"
                />
                <tact-switch
                  v-model="fileOptions.foundations"
                  :label="label.foundations"
                />
              </div>
            </div>
          </tact-popover>

          <tact-button
            size="sm"
            variant="outline"
            data-testid="studio-figma-copy"
            :prepend-icon="Copy"
            :disabled="isBusy || !included.size"
            @click="handleCopyKit"
          >
            {{ label.copy }}
          </tact-button>

          <tact-button
            size="sm"
            data-testid="studio-figma-download"
            :prepend-icon="Download"
            :disabled="isBusy || !included.size"
            @click="handleDownloadKit"
          >
            {{ label.download }}
          </tact-button>
        </div>
      </div>

      <tact-alert
        v-if="exportError"
        color="danger"
        variant="soft"
        class="mx-5 mt-4"
        data-testid="studio-figma-error"
        :title="exportError"
      />

      <tact-scroll-block
        class="min-h-0 flex-1"
        type="hover"
      >
        <div class="space-y-6 p-5">
          <section
            v-for="{ group, names } in visibleGroups"
            :key="group"
            class="space-y-3"
          >
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5">
                <tact-checkbox
                  :aria-label="group"
                  :model-value="names.every((n) => selectedSet.has(n))"
                  :indeterminate="
                    names.some((n) => selectedSet.has(n)) && !names.every((n) => selectedSet.has(n))
                  "
                  @update:model-value="() => handleToggleGroup(names)"
                />
                <h2 class="text-fg-900 text-sm font-semibold">{{ group }}</h2>
                <span class="text-fg-500 text-xs tabular-nums">
                  {{ names.filter((n) => included.has(n)).length }}/{{ names.length }}
                </span>
              </div>
              <tact-button
                size="xs"
                variant="ghost"
                color="neutral"
                @click="() => handleToggleGroup(names)"
              >
                {{ names.every((n) => selectedSet.has(n)) ? label.clearGroup : label.selectGroup }}
              </tact-button>
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div
                v-for="name in names"
                :key="name"
                class="bg-surface flex flex-col justify-between gap-2.5 rounded-lg border p-3.5 transition-colors"
                :class="
                  included.has(name)
                    ? 'border-primary/45'
                    : 'border-border-200 hover:border-border-300'
                "
              >
                <div class="space-y-1.5">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex min-w-0 items-center gap-2">
                      <tact-checkbox
                        :aria-label="name"
                        :model-value="selectedSet.has(name)"
                        @update:model-value="(val) => handleToggleItem(name, val)"
                      />
                      <button
                        type="button"
                        class="text-fg-900 hover:text-primary-ink focus-visible:ring-primary truncate rounded-xs text-left text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none"
                        @click="() => handleOpenInspector(name)"
                      >
                        {{ name }}
                      </button>
                    </div>
                    <tact-status-badge
                      v-if="isCustomized(name)"
                      size="xxs"
                      variant="soft"
                      color="primary"
                      :label="label.custom"
                    />
                    <tact-status-badge
                      v-else-if="requiredSet.has(name)"
                      size="xxs"
                      variant="soft"
                      color="neutral"
                      :label="label.dep"
                    />
                  </div>
                  <p class="text-fg-500 line-clamp-2 text-xs leading-relaxed">
                    {{ descriptions["Tact" + name] ?? "" }}
                  </p>
                </div>

                <div class="flex items-center justify-between gap-2 pt-1">
                  <span class="text-fg-500 text-[11px] tabular-nums">
                    {{ formatVariantsLabel(itemVariantCount(name), ru) }}
                  </span>
                  <div class="flex items-center gap-1">
                    <tact-button
                      size="xs"
                      variant="ghost"
                      color="neutral"
                      @click="() => handleOpenInspector(name)"
                    >
                      {{ label.configure }}
                    </tact-button>
                    <tact-button
                      size="xs"
                      variant="ghost"
                      color="neutral"
                      :icon="Copy"
                      :disabled="isBusy"
                      :aria-label="`${label.copy} ${name}`"
                      :title="`${label.copy} ${name}`"
                      @click="() => handleExportSingle(name, true)"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <p
            v-if="!visibleGroups.length"
            class="text-fg-500 py-16 text-center text-sm"
          >
            {{ label.noMatches }}
          </p>
        </div>
      </tact-scroll-block>
    </div>

    <studio-figma-inspector
      v-model:open="inspectorOpen"
      :name="inspected"
      :theme="theme"
      :tokens="props.editor.tokens.value"
      :plan="plan"
      :included="inspected ? selectedSet.has(inspected) : false"
      :is-dependency="inspected ? requiredSet.has(inspected) : false"
      :overrides="inspected ? componentAxes[inspected] : undefined"
      :busy="isBusy"
      :lang="props.lang"
      @toggle-include="handleToggleItem"
      @update-axis="handleUpdateAxis"
      @reset-axes="handleResetAxes"
      @select-component="handleOpenInspector"
      @export-single="handleExportSingle"
    />
  </div>
</template>
