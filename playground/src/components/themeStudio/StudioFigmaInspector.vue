<script setup lang="ts">
import { computed, ref } from "vue"
import { Copy, Download, Moon, RotateCcw, Sun } from "@lucide/vue"
import {
  componentRecipeAxes,
  type Recipe,
  recipes,
  selectedRecipes
} from "../../../../figma/recipes"
import { nativeDependencies, type Plan } from "../../../../figma/schema"
import {
  type PillGroupOption,
  type TabStripOption,
  TactButton,
  TactDrawer,
  TactPillGroup,
  TactProvider,
  TactScrollBlock,
  TactStatusBadge,
  TactSwitch,
  TactTabStrip,
  type UiTheme
} from "../../../../src"
import { type PlaygroundLang, usePlaygroundI18n } from "../../i18n"
import { initialValues, slotText } from "../../samples"
import {
  catalogEntries,
  componentGroupMap,
  formatVariantsLabel
} from "../../themeStudio/figmaCatalog"
import PreviewFrame from "../PreviewFrame.vue"

const AXIS_LABELS: Record<string, [string, string]> = {
  Size: ["Size", "Размер"],
  SizePx: ["Size", "Размер"],
  State: ["State", "Состояние"],
  Variant: ["Variant", "Вариант"],
  Tone: ["Tone", "Тон"],
  Value: ["Value", "Значение"],
  Orientation: ["Orientation", "Ориентация"],
  Mode: ["Mode", "Режим"],
  Format: ["Format", "Формат"],
  Width: ["Width", "Ширина"],
  Color: ["Color", "Цвет"]
}

const props = defineProps<{
  name: string | null
  theme: UiTheme
  tokens?: Record<string, string>
  plan: Plan
  included: boolean
  isDependency: boolean
  overrides?: Record<string, string[]>
  busy: boolean
  lang?: PlaygroundLang
}>()

const open = defineModel<boolean>("open", { default: false })

const emit = defineEmits<{
  "toggle-include": [name: string, value: boolean]
  "update-axis": [name: string, axis: string, values: string[]]
  "reset-axes": [name: string]
  "select-component": [name: string]
  "export-single": [name: string, clipboard: boolean]
}>()

const { lang: preferredLanguage, t } = usePlaygroundI18n()
const previewScheme = ref<"light" | "dark">("light")

const ru = computed(() => (props.lang ?? preferredLanguage.value) === "ru")
const entry = computed(() => (props.name ? catalogEntries.get(props.name) : undefined))
const group = computed(() => (props.name ? (componentGroupMap.get(props.name) ?? "Utilities") : ""))
const description = computed(() =>
  props.name
    ? ((t.value.componentDescriptions as Record<string, string>)["Tact" + props.name] ?? "")
    : ""
)

const availableAxes = computed(() => (props.name ? componentRecipeAxes(props.name) : {}))
const hasAxes = computed(() => Object.keys(availableAxes.value).length > 0)
const hasOverrides = computed(() => Boolean(props.overrides && Object.keys(props.overrides).length))
const deps = computed(() => (props.name ? [...(nativeDependencies[props.name] ?? [])] : []))

const activeRecipes = computed<Recipe[]>(() => {
  if (!props.name || !recipes[props.name]) return []
  return selectedRecipes(props.name, props.plan)
})

const variantCount = computed(() => (activeRecipes.value.length ? activeRecipes.value.length : 1))

const schemeOptions = computed<TabStripOption[]>(() => [
  {
    value: "light",
    label: "",
    icon: Sun,
    title: ru.value ? "Светлая" : "Light",
    ariaLabel: ru.value ? "Светлая" : "Light"
  },
  {
    value: "dark",
    label: "",
    icon: Moon,
    title: ru.value ? "Тёмная" : "Dark",
    ariaLabel: ru.value ? "Тёмная" : "Dark"
  }
])

const axisTitle = (axis: string) => {
  const pair = AXIS_LABELS[axis]
  return pair ? pair[ru.value ? 1 : 0] : axis
}

const axisOptions = (values: string[]): PillGroupOption[] =>
  values.map((v) => ({ value: v, label: v }))

const selectedAxisValues = (axis: string, allValues: string[]): string[] => {
  if (props.overrides?.[axis]) return props.overrides[axis]
  if (axis === "Size") return allValues.filter((v) => props.plan.sizes.includes(v))
  if (axis === "State")
    return allValues.filter(
      (v) => ["Editing", "Copied"].includes(v) || props.plan.states.includes(v)
    )
  if (axis === "Variant" && props.name === "Button")
    return allValues.filter((v) => props.plan.variants.includes(v))
  return allValues
}

const axisDisabledValues = (axis: string, allValues: string[]): string[] => {
  const current = selectedAxisValues(axis, allValues)
  return current.length <= 1 ? current : []
}

const recipeLabel = (recipe: Recipe) => Object.values(recipe.axes).join(" · ")

const recipeCardStyle = (recipe: Recipe) => {
  const styles: Record<string, string> = {}
  if (recipe.fill) styles.backgroundColor = `var(--ui-${recipe.fill})`
  if (recipe.ink) styles.color = `var(--ui-${recipe.ink})`
  if (recipe.border) styles.borderColor = `var(--ui-${recipe.border})`
  if (recipe.radius) styles.borderRadius = `var(--ui-${recipe.radius})`
  return styles
}

const handleSchemeChange = (val: string) => {
  if (val === "light" || val === "dark") previewScheme.value = val
}

const handleIncludeChange = (val: boolean) => {
  if (props.name) emit("toggle-include", props.name, val)
}

const handleAxisUpdate = (axis: string, values: string[]) => {
  if (!props.name || !values.length) return
  emit("update-axis", props.name, axis, values)
}

const handleResetAxes = () => {
  if (props.name) emit("reset-axes", props.name)
}

const handleCopySingle = () => {
  if (props.name) emit("export-single", props.name, true)
}

const handleDownloadSingle = () => {
  if (props.name) emit("export-single", props.name, false)
}
</script>

<template>
  <tact-drawer
    v-model="open"
    size="md"
    :title="props.name ?? ''"
    :description="description"
  >
    <tact-scroll-block
      v-if="props.name && entry"
      class="min-h-0 flex-1"
      type="hover"
    >
      <div class="space-y-5 px-6 py-4">
        <div
          class="border-border-200 bg-surface-100/50 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5"
        >
          <div class="flex flex-wrap items-center gap-2">
            <tact-status-badge
              size="sm"
              variant="soft"
              color="neutral"
              :label="group"
            />
            <tact-status-badge
              size="sm"
              variant="soft"
              color="primary"
              :label="formatVariantsLabel(variantCount, ru)"
            />
            <tact-status-badge
              v-if="props.isDependency && !props.included"
              size="sm"
              variant="soft"
              color="neutral"
              :label="ru ? 'Авто-зависимость' : 'Auto dependency'"
            />
          </div>
          <tact-switch
            :model-value="props.included"
            :label="ru ? 'В наборе' : 'In kit'"
            @update:model-value="handleIncludeChange"
          />
        </div>

        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-fg-900 text-xs font-semibold">
              {{ ru ? "Живое превью" : "Live preview" }}
            </span>
            <tact-tab-strip
              variant="segmented"
              size="sm"
              :aria-label="ru ? 'Тема превью' : 'Preview scheme'"
              :model-value="previewScheme"
              :options="schemeOptions"
              @update:model-value="handleSchemeChange"
            />
          </div>
          <div
            class="border-border-200 bg-background h-52 overflow-hidden rounded-lg border transition-colors duration-200"
          >
            <preview-frame
              thumbnail
              :key="props.name"
              :theme="props.theme"
              :dark="previewScheme === 'dark'"
              :name="entry.name"
              :text="slotText[entry.name] ?? ''"
              :values="initialValues(entry)"
            />
          </div>
        </div>

        <div
          v-if="hasAxes"
          class="space-y-3"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-fg-900 text-xs font-semibold">
              {{ ru ? "Варианты для экспорта" : "Export variants" }}
            </span>
            <tact-button
              v-if="hasOverrides"
              size="xs"
              variant="ghost"
              color="neutral"
              :prepend-icon="RotateCcw"
              @click="handleResetAxes"
            >
              {{ ru ? "Сбросить" : "Reset" }}
            </tact-button>
          </div>

          <div class="border-border-200 bg-surface space-y-3 rounded-lg border p-3.5">
            <div
              v-for="(values, axis) in availableAxes"
              :key="axis"
              class="flex flex-wrap items-center gap-2"
            >
              <span class="text-fg-500 w-24 shrink-0 text-xs">{{ axisTitle(axis) }}</span>
              <tact-pill-group
                variant="filter"
                :options="axisOptions(values)"
                :selected-values="selectedAxisValues(axis, values)"
                :disabled-values="axisDisabledValues(axis, values)"
                @update:selected-values="(vals) => handleAxisUpdate(axis, vals)"
              />
            </div>
          </div>

          <div class="space-y-2">
            <span class="text-fg-500 text-xs font-medium">
              {{ ru ? "Превью выбранных вариантов" : "Selected variants preview" }}
              ({{ activeRecipes.length }})
            </span>
            <tact-provider
              v-bind="props.theme"
              :tokens="props.tokens"
              :scheme="previewScheme"
            >
              <div
                class="border-border-200 bg-background grid max-h-60 grid-cols-2 gap-2 overflow-hidden rounded-lg border p-3 sm:grid-cols-3"
              >
                <tact-scroll-block
                  class="col-span-full max-h-54"
                  type="hover"
                >
                  <div class="grid grid-cols-2 gap-2 pe-1 sm:grid-cols-3">
                    <div
                      v-for="(recipe, idx) in activeRecipes"
                      :key="idx"
                      class="border-border-200 bg-surface flex flex-col gap-1.5 rounded-md border p-2"
                    >
                      <span class="text-fg-500 truncate text-[11px]">
                        {{ recipeLabel(recipe) }}
                      </span>
                      <div
                        class="flex min-h-8 items-center justify-center rounded-sm border border-transparent px-2.5 py-1 text-xs font-medium"
                        :class="{ 'opacity-50': recipe.axes.State === 'Disabled' }"
                        :style="recipeCardStyle(recipe)"
                      >
                        <span
                          v-if="recipe.mark"
                          class="me-1.5"
                        >
                          {{ recipe.mark }}
                        </span>
                        <span class="truncate">
                          {{ recipe.title || recipe.text || recipeLabel(recipe) }}
                        </span>
                      </div>
                    </div>
                  </div>
                </tact-scroll-block>
              </div>
            </tact-provider>
          </div>
        </div>

        <div
          v-else
          class="border-border-200 bg-surface-100/50 text-fg-500 rounded-lg border p-3.5 text-xs leading-relaxed"
        >
          {{
            ru
              ? "Нативный составной компонент Figma с переменными темы и автоматической поддержкой светлой и тёмной схем."
              : "Native multi-part Figma component wired to theme variables with Light and Dark mode support."
          }}
        </div>

        <div
          v-if="deps.length"
          class="space-y-2"
        >
          <span class="text-fg-900 text-xs font-semibold">
            {{ ru ? "Зависимости (включаются автоматически)" : "Dependencies (auto-included)" }}
          </span>
          <div class="flex flex-wrap gap-1.5">
            <tact-button
              v-for="dep in deps"
              :key="dep"
              size="xs"
              variant="outline"
              color="neutral"
              @click="() => emit('select-component', dep)"
            >
              {{ dep }}
            </tact-button>
          </div>
        </div>
      </div>
    </tact-scroll-block>

    <template #footer>
      <div class="flex w-full flex-wrap items-center justify-between gap-2">
        <span class="text-fg-500 text-xs">
          {{ ru ? `Быстрый экспорт только ${props.name}` : `Quick export ${props.name} only` }}
        </span>
        <div class="flex items-center gap-2">
          <tact-button
            size="sm"
            variant="outline"
            :prepend-icon="Copy"
            :disabled="props.busy"
            @click="handleCopySingle"
          >
            {{ ru ? "Копировать" : "Copy" }}
          </tact-button>
          <tact-button
            size="sm"
            :prepend-icon="Download"
            :disabled="props.busy"
            @click="handleDownloadSingle"
          >
            {{ ru ? "Скачать" : "Download" }}
          </tact-button>
        </div>
      </div>
    </template>
  </tact-drawer>
</template>
