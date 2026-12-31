<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { ChevronDown, Plus, RotateCcw, Trash2 } from "@lucide/vue"
import {
  accentForeground,
  colorScale,
  contrastRatio,
  fontPresets,
  semanticColors,
  TactButton,
  TactCollapse,
  TactColorPicker,
  TactIcon,
  TactInput,
  TactScrollBlock,
  TactSelect,
  TactSwitch,
  TactTabStrip,
  type ThemeAuditIssue,
  type UiPreset,
  type UiTheme
} from "../../../../src"
import { autoDarkTone, darkDefaults, validHex } from "../../../../src/lib/design"
import { localizeAuditIssue, usePlaygroundI18n } from "../../i18n"
import type { ThemeTab } from "../../navigation"
import { optionsFor } from "../../options"
import type { CuratedTheme } from "../../themeStudio/curatedThemes"
import type { useThemeStudioDraft } from "../../themeStudio/draft"
import RangeSetting from "../RangeSetting.vue"
import ThemeInspector from "../ThemeInspector.vue"
import ThemePresetBar from "../ThemePresetBar.vue"
import StudioColorShift from "./StudioColorShift.vue"
import StudioFontPicker from "./StudioFontPicker.vue"

type Editor = ReturnType<typeof useThemeStudioDraft>
type Category = "colors" | "typography" | "other"
type SectionId =
  | "glass"
  | "brand"
  | "roles"
  | "palette"
  | "font"
  | "type"
  | "geometry"
  | "components"
  | "surface"
  | "motion"

const props = withDefaults(
  defineProps<{
    editor: Editor
    scheme: "light" | "dark"
    issues?: readonly ThemeAuditIssue[]
    savedNames?: readonly string[]
    activeCuratedId?: string
    liveSiteTheme?: boolean
    routeTab?: ThemeTab
    focusTarget?: string
    focusNonce?: number
  }>(),
  {
    issues: () => [],
    savedNames: () => [],
    activeCuratedId: "",
    liveSiteTheme: true,
    routeTab: "overview",
    focusTarget: "",
    focusNonce: 0
  }
)
const emit = defineEmits<{
  "select-preset": [preset: UiPreset]
  "select-curated": [theme: CuratedTheme]
  "load-saved": [name: string]
  "navigate-tab": [tab: ThemeTab]
  "update:live-site-theme": [value: boolean]
  "apply-site-theme": []
  "reset-site-theme": []
}>()
const { lang, t } = usePlaygroundI18n()

const copy = computed(() =>
  lang.value === "ru"
    ? {
        controls: "Настройки темы",
        preset: "Пресет",
        colors: "Цвета",
        typography: "Типографика",
        other: "Другое",
        brand: "Основные цвета",
        glassTitle: "Liquid Glass",
        glassClear: "Прозрачный",
        glassLiquid: "Баланс",
        glassFrosted: "Матовый",
        glassIntensity: "Степень стекла",
        glassRefraction: "Преломление (Chrome)",
        roles: "Цветовые роли",
        palette: "Палитра",
        type: "Настройки шрифта",
        geometry: "Геометрия",
        components: "Точечные правки компонентов",
        surface: "Поверхности и иконки",
        motion: "Анимация",
        accent: "Акцент",
        neutral: "Нейтральная палитра",
        radius: "Скругления",
        density: "Плотность",
        elevation: "Тени",
        saturation: "Насыщенность",
        font: "Шрифт",
        shape: "Форма кнопок",
        slot: "Слот текста кнопки",
        slotNormal: "Обычный",
        slotBold: "Жирный",
        slotQuiet: "Приглушённый",
        role: "Цветовая роль",
        dark: "Тёмный",
        light: "Светлый",
        scheme: "Режим цвета",
        roleColor: "Цвет роли",
        customRole: "Новая роль",
        addRole: "Добавить роль",
        removeRole: "Удалить пользовательскую роль",
        inherited: "Унаследовано",
        edited: "Изменено",
        reset: "Вернуть унаследованное значение",
        audit: "Замечания аудита",
        auditHint: "Открыть соответствующую настройку",
        invalidColor: "Введи цвет в формате #RRGGBB",
        roleError: "Нужна уникальная роль: латинские буквы, цифры и дефисы.",
        inheritsPalette: "Точная настройка относится только к выбранной роли и режиму."
      }
    : {
        controls: "Theme controls",
        preset: "Preset",
        colors: "Colors",
        typography: "Typography",
        other: "Other",
        brand: "Brand colors",
        glassTitle: "Liquid Glass",
        glassClear: "Clear",
        glassLiquid: "Liquid",
        glassFrosted: "Frosted",
        glassIntensity: "Glass intensity",
        glassRefraction: "Refraction (Chrome)",
        roles: "Color roles",
        palette: "Palette adjustments",
        type: "Type settings",
        geometry: "Geometry",
        components: "Component overrides",
        surface: "Surfaces & icons",
        motion: "Motion",
        accent: "Accent",
        neutral: "Neutral palette",
        radius: "Radius",
        density: "Density",
        elevation: "Elevation",
        saturation: "Saturation",
        font: "Typeface",
        shape: "Button shape",
        slot: "Button label slot",
        slotNormal: "Regular",
        slotBold: "Bold",
        slotQuiet: "Muted",
        role: "Color role",
        dark: "Dark",
        light: "Light",
        scheme: "Color scheme",
        roleColor: "Role color",
        customRole: "New role",
        addRole: "Add role",
        removeRole: "Remove custom role",
        inherited: "Inherited",
        edited: "Overridden",
        reset: "Reset to inherited",
        audit: "Audit findings",
        auditHint: "Open the relevant setting",
        invalidColor: "Use a color in #RRGGBB format",
        roleError: "Use a unique name with letters, numbers, or dashes.",
        inheritsPalette: "Applies to this role and scheme only."
      }
)

const theme = computed(() => props.editor.theme.value)
const category = ref<Category>("colors")
const sections = ref<Record<SectionId, boolean>>({
  glass: true,
  brand: true,
  roles: false,
  palette: false,
  font: true,
  type: false,
  geometry: true,
  components: false,
  surface: false,
  motion: false
})

const GLASS_MODES = {
  clear: { blur: 12, opacity: 0.48, intensity: 0.38, refraction: "1.25" },
  liquid: { blur: 20, opacity: 0.58, intensity: 0.32, refraction: "1" },
  frosted: { blur: 38, opacity: 0.8, intensity: 0.22, refraction: "0.55" }
} as const
type GlassMode = keyof typeof GLASS_MODES

const isGlassTheme = computed(
  () => theme.value.preset === "glass" || theme.value.surface.style === "glass"
)
const glassModeOptions = computed(() => [
  { value: "clear", label: copy.value.glassClear },
  { value: "liquid", label: copy.value.glassLiquid },
  { value: "frosted", label: copy.value.glassFrosted }
])
const glassMode = computed<GlassMode>(() => {
  const op = theme.value.surface.opacity
  if (op <= 0.55) return "clear"
  if (op >= 0.73) return "frosted"
  return "liquid"
})
const glassIntensity = computed(() => {
  const op = theme.value.surface.opacity
  return Math.round(Math.max(0, Math.min(100, ((0.84 - op) / (0.84 - 0.46)) * 100)))
})
const glassRefraction = computed(() => {
  const raw = props.editor.tokens.value?.["--ui-glass-refraction"]
  const parsed = raw !== undefined ? parseFloat(raw) : 1
  return Number.isFinite(parsed) ? Math.max(0, Math.min(1.5, parsed)) : 1
})

const applyGlassMode = (mode: string) => {
  if (mode !== "clear" && mode !== "liquid" && mode !== "frosted") return
  const preset = GLASS_MODES[mode]
  props.editor.set(["surface", "blur"], preset.blur)
  props.editor.set(["surface", "opacity"], preset.opacity)
  props.editor.set(["background", "intensity"], preset.intensity)
  props.editor.set(["tokens", "--ui-glass-refraction"], preset.refraction)
}

const setGlassIntensity = (percent: number) => {
  const t = Math.max(0, Math.min(1, percent / 100))
  const opacity = Number((0.84 - t * (0.84 - 0.46)).toFixed(2))
  const blur = Math.round(40 - t * 29)
  const bgIntensity = Number((0.2 + t * 0.18).toFixed(2))
  props.editor.set(["surface", "opacity"], opacity)
  props.editor.set(["surface", "blur"], blur)
  props.editor.set(["background", "intensity"], bgIntensity)
}

const setGlassRefraction = (value: number) => {
  const clamped = Number(Math.max(0, Math.min(1.5, value)).toFixed(2))
  props.editor.set(["tokens", "--ui-glass-refraction"], String(clamped))
}
const categories = computed(() => [
  { value: "colors", label: copy.value.colors },
  { value: "typography", label: copy.value.typography },
  { value: "other", label: copy.value.other }
])
const paletteScheme = ref(props.scheme)
const role = ref("primary")
const showIssues = ref(false)
const accentInput = ref("")
const roleInput = ref("")
const customRoleInput = ref("")
const addRoleOpen = ref(false)
const accentError = ref(false)
const roleError = ref(false)
const customRoleError = ref(false)

const selectUi = { option: "text-xs py-1.5", trigger: "text-xs" }
const collapseUi = {
  root: "studio-section",
  trigger: "px-3 py-2.5 text-xs font-medium",
  content: "px-3 pb-3 pt-1"
}
const pickerUi = { content: "studio-color-popover" }
const rangeFieldUi = { root: "min-w-0", field: "min-w-0", input: "font-mono tabular-nums text-xs" }
const path = {
  accent: ["accent"],
  saturation: ["saturation"],
  buttonShape: ["shape", "button"],
  buttonLabel: ["components", "Button", "ui", "label"]
} as const
const brandFields = computed(() => [
  {
    id: "neutral",
    path: ["neutral"],
    label: copy.value.neutral,
    value: theme.value.neutral,
    values: ["gray", "zinc", "slate", "stone", "sand", "midnight"]
  }
])
const typeFields = computed(() => [
  {
    id: "font",
    path: ["typography", "preset"],
    label: copy.value.font,
    value: theme.value.typography.preset,
    values: Object.keys(fontPresets)
  }
])
const typeRanges = computed(
  () =>
    [
      { key: "scale", label: t.value.themes.inspector.scale, min: 0.75, max: 1.5, step: 0.05 },
      {
        key: "headingWeight",
        label: t.value.themes.inspector.headingWeight,
        min: 300,
        max: 900,
        step: 50
      },
      {
        key: "bodyWeight",
        label: t.value.themes.inspector.bodyWeight,
        min: 300,
        max: 800,
        step: 50
      },
      {
        key: "tracking",
        label: t.value.themes.inspector.tracking,
        min: -0.08,
        max: 0.12,
        step: 0.01
      },
      { key: "lineHeight", label: t.value.themes.inspector.lineHeight, min: 1, max: 2, step: 0.05 }
    ] as const
)
const typeSwitches = computed(
  () =>
    [
      { key: "adaptive", label: t.value.themes.inspector.responsiveHeadings },
      { key: "tabular", label: t.value.themes.inspector.tabularNumbers }
    ] as const
)
const geometryFields = computed(() => [
  {
    id: "density",
    path: ["density"],
    label: copy.value.density,
    value: theme.value.density,
    values: ["compact", "normal", "comfortable"]
  },
  {
    id: "radius",
    path: ["radius"],
    label: copy.value.radius,
    value: theme.value.radius,
    values: ["none", "sm", "md", "lg", "xl", "full"]
  },
  {
    id: "elevation",
    path: ["elevation"],
    label: copy.value.elevation,
    value: theme.value.elevation,
    values: ["flat", "subtle", "raised"]
  }
])
const geometry = ["none", "sm", "md", "lg", "xl", "full", "pill", "circle"] as const
const editableFields = computed(() => {
  if (category.value === "colors") return brandFields.value
  if (category.value === "typography") return typeFields.value
  return geometryFields.value
})
const summarySection = computed(() =>
  category.value === "other" ? "geometry" : category.value === "typography" ? "font" : "brand"
)
const panelLabel = computed(() =>
  category.value === "colors"
    ? copy.value.brand
    : category.value === "typography"
      ? copy.value.typography
      : copy.value.geometry
)

const accentPath = computed(() =>
  theme.value.colors.primary ? ["colors", "primary"] : path.accent
)
const roles = computed(() =>
  Array.from(
    new Set([
      "primary",
      ...Object.keys(semanticColors),
      ...Object.keys(theme.value.colors),
      ...Object.keys(theme.value.darkColors)
    ])
  )
)
const rolePath = computed(() =>
  paletteScheme.value === "dark"
    ? ["darkColors", role.value]
    : role.value === "primary"
      ? accentPath.value
      : ["colors", role.value]
)
const roleColor = computed(() => {
  const key = role.value
  const light =
    key === "primary"
      ? theme.value.accent
      : (theme.value.colors[key] ?? (semanticColors as Record<string, string>)[key])
  if (paletteScheme.value === "light") return light ?? theme.value.accent
  const darkBase =
    key === "primary"
      ? autoDarkTone(theme.value.accent)
      : (theme.value.colors[key] ?? (darkDefaults as Record<string, string>)[key])
  return theme.value.darkColors[key] ?? darkBase ?? light ?? theme.value.accent
})
const roleContrast = computed(() => {
  const hex = roleColor.value
  const shades = colorScale(hex, theme.value.saturation)
  const dark = paletteScheme.value === "dark"
  return {
    solid: contrastRatio(hex, accentForeground(hex)).toFixed(2),
    soft: contrastRatio(shades[dark ? 2 : 7], shades[dark ? 10 : 0]).toFixed(2)
  }
})
const canRemoveRole = computed(
  () => role.value !== "primary" && !Object.hasOwn(semanticColors, role.value)
)
const slotValue = computed(() => props.editor.components.value?.Button?.ui?.label ?? "")
const slotOptions = computed(() => [
  { value: "", label: copy.value.inherited, testId: "studio-button-slot-inherit" },
  { value: "font-normal", label: copy.value.slotNormal, testId: "studio-button-slot-regular" },
  { value: "font-bold", label: copy.value.slotBold, testId: "studio-button-slot-bold" },
  { value: "opacity-70", label: copy.value.slotQuiet, testId: "studio-button-slot-muted" }
])
const shapeOptions = computed(() => [
  { value: "", label: copy.value.inherited, testId: "studio-button-shape-inherit" },
  ...optionsFor(geometry).map((option) => ({
    ...option,
    testId: "studio-button-shape-" + option.value
  }))
])
const buttonShape = computed(() =>
  props.editor.hasOverride(path.buttonShape) ? (theme.value.shape.button ?? "") : ""
)
const allSlotOptions = computed(() =>
  slotValue.value && !slotOptions.value.some((item) => item.value === slotValue.value)
    ? [...slotOptions.value, { value: slotValue.value, label: slotValue.value }]
    : slotOptions.value
)

const cloneTheme = (value: UiTheme): UiTheme => JSON.parse(JSON.stringify(value)) as UiTheme
const inspectorTheme = ref(cloneTheme(theme.value))
let syncing = false
let applyingInspector = false
watch(
  theme,
  (value) => {
    if (applyingInspector) return
    syncing = true
    inspectorTheme.value = cloneTheme(value)
    syncing = false
  },
  { flush: "sync" }
)
watch(
  inspectorTheme,
  (value) => {
    if (syncing) return
    applyingInspector = true
    props.editor.replaceTheme(cloneTheme(value))
    applyingInspector = false
  },
  { deep: true, flush: "sync" }
)

watch(
  () => theme.value.accent,
  (value) => {
    accentInput.value = value
    accentError.value = false
  },
  { immediate: true }
)
watch(
  roleColor,
  (value) => {
    roleInput.value = value
    roleError.value = false
  },
  { immediate: true }
)
watch(
  () => props.scheme,
  (value) => {
    paletteScheme.value = value
  }
)
watch(roles, (all) => {
  if (!all.includes(role.value)) role.value = "primary"
})
watch(
  () => props.routeTab,
  (tab) => {
    if (tab === "tokens") return
    category.value =
      tab === "typography"
        ? "typography"
        : tab === "surfaces" || tab === "motion"
          ? "other"
          : "colors"
    if (tab === "motion") sections.value.motion = true
  },
  { immediate: true }
)

function setCategory(value: string) {
  if (value !== "colors" && value !== "typography" && value !== "other") return
  category.value = value
  emit("navigate-tab", value === "other" ? "surfaces" : value)
}
function setAccent(value: string = accentInput.value) {
  const hex = value.trim()
  if (!validHex(hex)) {
    accentError.value = true
    return
  }
  accentError.value = false
  if (hex.toLowerCase() !== theme.value.accent.toLowerCase())
    props.editor.set(accentPath.value, hex)
}
function setRoleColor(value: string = roleInput.value) {
  const hex = value.trim()
  if (!validHex(hex)) {
    roleError.value = true
    return
  }
  roleError.value = false
  if (hex.toLowerCase() !== roleColor.value.toLowerCase()) props.editor.set(rolePath.value, hex)
}
function resetAccent() {
  props.editor.beginGesture()
  props.editor.reset(path.accent)
  props.editor.reset(["colors", "primary"])
  props.editor.endGesture()
}
function addRole() {
  const name = customRoleInput.value.trim().toLowerCase()
  if (
    !/^[a-z][a-z0-9-]{0,30}$/.test(name) ||
    roles.value.includes(name) ||
    ["neutral", "bg", "fg", "surface", "gray", "border"].includes(name) ||
    Object.keys(theme.value.colors).length >= 30
  ) {
    customRoleError.value = true
    return
  }
  if (!props.editor.set(["colors", name], roleColor.value)) {
    customRoleError.value = true
    return
  }
  role.value = name
  customRoleInput.value = ""
  customRoleError.value = false
  addRoleOpen.value = false
}
function removeRole() {
  if (!canRemoveRole.value) return
  const name = role.value
  props.editor.beginGesture()
  props.editor.reset(["colors", name])
  props.editor.reset(["darkColors", name])
  props.editor.endGesture()
  role.value = "primary"
}
const issueText = (issue: ThemeAuditIssue) => localizeAuditIssue(issue, lang.value)

async function reveal(next: Category, section: SectionId, focusId?: string) {
  setCategory(next)
  sections.value[section] = true
  await nextTick()
  const node = document.getElementById(focusId ?? "studio-section-" + section)
  node?.focus()
  node?.scrollIntoView({ block: "nearest" })
}
async function focusIssue(issue: ThemeAuditIssue) {
  if (issue.category === "spacing") return reveal("other", "geometry", "studio-control-density")
  if (issue.category === "typography") return reveal("typography", "type")
  if (issue.category === "radius")
    return issue.code === "radius-button-card"
      ? reveal("other", "components", "studio-button-shape")
      : reveal("other", "geometry", "studio-control-radius")
  if (issue.category === "contrast") {
    role.value = issue.role && roles.value.includes(issue.role) ? issue.role : "primary"
    paletteScheme.value = issue.scheme ?? props.scheme
    return reveal("colors", "roles", "studio-role-color")
  }
  return reveal("other", "surface")
}
watch(
  () => [props.focusTarget, props.focusNonce] as const,
  async ([target]) => {
    if (!target) return
    const issue = props.issues.find((item) => item.id === target || item.category === target)
    if (issue) {
      await focusIssue(issue)
      return
    }
    const key = target.toLowerCase()
    if (key.startsWith("color:")) {
      const name = key.slice("color:".length)
      role.value = roles.value.includes(name) ? name : "primary"
      paletteScheme.value = props.scheme
      await reveal("colors", "roles", "studio-role-color")
    } else if (key === "typography") {
      await reveal("typography", "type")
    } else if (key === "motion") {
      await reveal("other", "motion")
    } else if (key === "radius") {
      await reveal("other", "geometry", "studio-control-radius")
    } else if (key.includes("button")) {
      await reveal("other", "components", "studio-button-shape")
    } else if (["input", "select", "textarea"].includes(key)) {
      await reveal("other", "components")
    } else if (["switch", "checkbox", "tabstrip", "range"].includes(key)) {
      await reveal("other", "geometry", "studio-control-radius")
    } else {
      await reveal("other", "surface")
    }
  }
)

let gestureActive = false
function beginGesture(event: PointerEvent) {
  if (event.button !== 0 || gestureActive) return
  const element = event.target as HTMLElement | null
  if (!element?.closest('[role="slider"], .studio-color-popover')) return
  gestureActive = true
  props.editor.beginGesture()
  window.addEventListener("pointerup", endGesture, { once: true })
  window.addEventListener("pointercancel", endGesture, { once: true })
  window.addEventListener("blur", endGesture, { once: true })
}
function endGesture() {
  window.removeEventListener("pointerup", endGesture)
  window.removeEventListener("pointercancel", endGesture)
  window.removeEventListener("blur", endGesture)
  if (!gestureActive) return
  gestureActive = false
  props.editor.endGesture()
}
function beginColorGesture(event: PointerEvent) {
  if ((event.target as HTMLElement | null)?.closest(".studio-color-popover")) beginGesture(event)
}
onMounted(() => window.addEventListener("pointerdown", beginColorGesture, true))
onBeforeUnmount(() => {
  window.removeEventListener("pointerdown", beginColorGesture, true)
  endGesture()
})
</script>

<template>
  <section
    class="studio-controls"
    data-testid="studio-controls"
    :aria-label="copy.controls"
    @pointerdown.capture="beginGesture"
  >
    <header class="studio-controls-head">
      <theme-preset-bar
        :model-value="theme.preset"
        :active-curated-id="props.activeCuratedId"
        :saved-names="props.savedNames"
        :live-site-theme="props.liveSiteTheme"
        @select="(preset) => emit('select-preset', preset)"
        @select-curated="(entry) => emit('select-curated', entry)"
        @load-saved="(name) => emit('load-saved', name)"
        @update:live-site-theme="(value) => emit('update:live-site-theme', value)"
        @apply-site-theme="() => emit('apply-site-theme')"
        @reset-site-theme="() => emit('reset-site-theme')"
      />
      <div class="studio-category-bar">
        <tact-tab-strip
          :model-value="category"
          :options="categories"
          :aria-label="copy.controls"
          data-testid="studio-control-tabs"
          class="studio-category"
          full-width
          variant="segmented"
          size="sm"
          @update:model-value="setCategory"
        />
      </div>
    </header>

    <tact-scroll-block
      class="studio-control-scroll"
      type="hover"
    >
      <div class="studio-control-body">
        <tact-collapse
          v-if="category === 'colors' && isGlassTheme"
          id="studio-section-glass"
          v-model="sections.glass"
          :summary="copy.glassTitle"
          :ui="collapseUi"
          variant="plain"
        >
          <div class="studio-section-stack">
            <tact-tab-strip
              :model-value="glassMode"
              :options="glassModeOptions"
              :aria-label="copy.glassTitle"
              full-width
              variant="segmented"
              size="sm"
              @update:model-value="applyGlassMode"
            />
            <range-setting
              :model-value="glassIntensity"
              :label="copy.glassIntensity"
              :min="0"
              :max="100"
              :step="5"
              unit="%"
              @update:model-value="setGlassIntensity"
            />
            <range-setting
              :model-value="glassRefraction"
              :label="copy.glassRefraction"
              :min="0"
              :max="1.5"
              :step="0.05"
              @update:model-value="setGlassRefraction"
            />
          </div>
        </tact-collapse>

        <tact-collapse
          :key="category"
          v-model="sections[summarySection]"
          :summary="panelLabel"
          :ui="collapseUi"
          variant="plain"
          :id="'studio-section-' + summarySection"
        >
          <div
            v-if="category === 'colors'"
            class="studio-control-row"
          >
            <label
              for="studio-accent"
              class="studio-label"
            >
              {{ copy.accent }}
            </label>
            <div class="studio-color-row">
              <tact-color-picker
                :model-value="theme.accent"
                :ui="pickerUi"
                size="sm"
                align="start"
                @update:model-value="setAccent"
              >
                <template #trigger>
                  <button
                    type="button"
                    class="studio-swatch"
                    :aria-label="copy.accent"
                    :style="{ '--studio-swatch': theme.accent }"
                  />
                </template>
              </tact-color-picker>
              <tact-input
                id="studio-accent"
                :model-value="accentInput"
                data-testid="studio-accent"
                :error="accentError ? copy.invalidColor : undefined"
                :ui="rangeFieldUi"
                size="sm"
                maxlength="7"
                :spellcheck="false"
                :title="props.editor.hasOverride(accentPath) ? copy.edited : copy.inherited"
                @update:model-value="accentInput = String($event)"
                @blur="setAccent()"
                @keydown.enter.prevent="setAccent()"
              />
              <tact-button
                v-if="props.editor.hasOverride(accentPath)"
                :icon="RotateCcw"
                :aria-label="copy.reset + ': ' + copy.accent"
                :title="copy.reset"
                size="xs"
                color="neutral"
                variant="ghost"
                @click="resetAccent"
              />
            </div>
          </div>

          <div
            v-for="field in editableFields"
            :key="field.id"
            class="studio-control-row"
          >
            <span
              class="studio-label"
              :title="props.editor.hasOverride(field.path) ? copy.edited : copy.inherited"
            >
              {{ field.label }}
            </span>
            <div class="studio-field-row">
              <studio-font-picker
                v-if="field.id === 'font'"
                :model-value="field.value"
                :label="field.label"
                @update:model-value="props.editor.set(field.path, $event)"
              />
              <tact-select
                v-else
                :id="'studio-control-' + field.id"
                :model-value="field.value"
                :label="field.label"
                :options="optionsFor(field.values)"
                :ui="selectUi"
                size="sm"
                hide-label
                width="w-full"
                min-width="0"
                @update:model-value="props.editor.set(field.path, $event)"
              />
              <tact-button
                v-if="props.editor.hasOverride(field.path)"
                :icon="RotateCcw"
                :aria-label="copy.reset + ': ' + field.label"
                :title="copy.reset"
                size="xs"
                color="neutral"
                variant="ghost"
                @click="props.editor.reset(field.path)"
              />
            </div>
          </div>
        </tact-collapse>

        <template v-if="category === 'colors'">
          <tact-collapse
            id="studio-section-roles"
            v-model="sections.roles"
            :summary="copy.roles"
            :ui="collapseUi"
            variant="plain"
            tabindex="-1"
          >
            <div class="studio-section-stack">
              <tact-tab-strip
                v-model="paletteScheme"
                :options="[
                  { value: 'light', label: copy.light },
                  { value: 'dark', label: copy.dark }
                ]"
                :aria-label="copy.scheme"
                size="sm"
                variant="segmented"
                full-width
              />
              <div class="studio-control-row">
                <span class="studio-label">{{ copy.role }}</span>
                <div class="studio-color-row">
                  <tact-select
                    id="studio-color-role"
                    v-model="role"
                    :label="copy.role"
                    :options="optionsFor(roles)"
                    :ui="selectUi"
                    size="sm"
                    hide-label
                    width="w-full"
                    min-width="0"
                  />
                  <tact-button
                    v-if="canRemoveRole"
                    :icon="Trash2"
                    :aria-label="copy.removeRole"
                    :title="copy.removeRole"
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    @click="removeRole"
                  />
                  <tact-button
                    :icon="Plus"
                    :aria-label="copy.addRole"
                    :title="copy.addRole"
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    @click="addRoleOpen = !addRoleOpen"
                  />
                </div>
              </div>
              <div
                v-if="addRoleOpen"
                class="studio-color-row"
              >
                <tact-input
                  v-model="customRoleInput"
                  :label="copy.customRole"
                  label-position="hidden"
                  :placeholder="copy.customRole"
                  :error="customRoleError ? copy.roleError : undefined"
                  :ui="rangeFieldUi"
                  maxlength="31"
                  size="sm"
                  @keydown.enter.prevent="addRole"
                />
                <tact-button
                  size="xs"
                  color="neutral"
                  variant="soft"
                  @click="addRole"
                >
                  {{ copy.addRole }}
                </tact-button>
              </div>
              <div class="studio-control-row">
                <label
                  for="studio-role-color"
                  class="studio-label"
                >
                  {{ copy.roleColor }}
                </label>
                <div class="studio-color-row">
                  <tact-color-picker
                    :model-value="roleColor"
                    :ui="pickerUi"
                    size="sm"
                    align="start"
                    @update:model-value="setRoleColor"
                  >
                    <template #trigger>
                      <button
                        type="button"
                        class="studio-swatch"
                        :aria-label="copy.roleColor"
                        :style="{ '--studio-swatch': roleColor }"
                      />
                    </template>
                  </tact-color-picker>
                  <tact-input
                    id="studio-role-color"
                    :model-value="roleInput"
                    data-testid="studio-role-color"
                    :error="roleError ? copy.invalidColor : undefined"
                    :ui="rangeFieldUi"
                    size="sm"
                    maxlength="7"
                    :spellcheck="false"
                    :title="props.editor.hasOverride(rolePath) ? copy.edited : copy.inherited"
                    @update:model-value="roleInput = String($event)"
                    @blur="setRoleColor()"
                    @keydown.enter.prevent="setRoleColor()"
                  />
                  <tact-button
                    v-if="props.editor.hasOverride(rolePath)"
                    :icon="RotateCcw"
                    :aria-label="copy.reset + ': ' + copy.roleColor"
                    :title="copy.reset"
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    @click="
                      paletteScheme === 'light' && role === 'primary'
                        ? resetAccent()
                        : props.editor.reset(rolePath)
                    "
                  />
                </div>
              </div>
              <p
                class="studio-hint"
                :data-overridden="props.editor.hasOverride(rolePath)"
              >
                {{ props.editor.hasOverride(rolePath) ? copy.edited : copy.inherited }}.
                {{ copy.inheritsPalette }}
              </p>
              <p class="studio-hint studio-contrast">
                Solid {{ roleContrast.solid }}:1 · Soft {{ roleContrast.soft }}:1
              </p>
            </div>
          </tact-collapse>
          <tact-collapse
            id="studio-section-palette"
            v-model="sections.palette"
            :summary="copy.palette"
            :ui="collapseUi"
            variant="plain"
          >
            <div class="space-y-3">
              <div class="studio-aux-row">
                <range-setting
                  :model-value="theme.saturation"
                  :label="copy.saturation"
                  :min="0"
                  :max="2"
                  :step="0.05"
                  @update:model-value="props.editor.set(path.saturation, $event)"
                />
                <tact-button
                  v-if="props.editor.hasOverride(path.saturation)"
                  :icon="RotateCcw"
                  :aria-label="copy.reset"
                  :title="copy.reset"
                  size="xs"
                  color="neutral"
                  variant="ghost"
                  @click="props.editor.reset(path.saturation)"
                />
              </div>
              <div class="border-border-100 border-t pt-3">
                <studio-color-shift :editor="props.editor" />
              </div>
            </div>
          </tact-collapse>
        </template>

        <tact-collapse
          v-if="category === 'typography'"
          id="studio-section-type"
          v-model="sections.type"
          :summary="copy.type"
          :ui="collapseUi"
          variant="plain"
          tabindex="-1"
        >
          <div class="studio-section-stack">
            <div
              v-for="field in typeRanges"
              :key="field.key"
              class="studio-aux-row"
            >
              <range-setting
                :model-value="theme.typography[field.key]"
                :label="field.label"
                :min="field.min"
                :max="field.max"
                :step="field.step"
                @update:model-value="props.editor.set(['typography', field.key], $event)"
              />
              <tact-button
                v-if="props.editor.hasOverride(['typography', field.key])"
                :icon="RotateCcw"
                :aria-label="copy.reset + ': ' + field.label"
                :title="copy.reset"
                size="xs"
                color="neutral"
                variant="ghost"
                @click="props.editor.reset(['typography', field.key])"
              />
            </div>
            <div
              v-for="field in typeSwitches"
              :key="field.key"
              class="studio-aux-row"
            >
              <tact-switch
                :model-value="theme.typography[field.key]"
                :label="field.label"
                @update:model-value="props.editor.set(['typography', field.key], $event)"
              />
              <tact-button
                v-if="props.editor.hasOverride(['typography', field.key])"
                :icon="RotateCcw"
                :aria-label="copy.reset + ': ' + field.label"
                :title="copy.reset"
                size="xs"
                color="neutral"
                variant="ghost"
                @click="props.editor.reset(['typography', field.key])"
              />
            </div>
          </div>
        </tact-collapse>

        <template v-if="category === 'other'">
          <tact-collapse
            id="studio-section-components"
            v-model="sections.components"
            :summary="copy.components"
            :ui="collapseUi"
            variant="plain"
            tabindex="-1"
          >
            <div class="studio-section-stack">
              <div class="studio-control-row">
                <span
                  class="studio-label"
                  :title="props.editor.hasOverride(path.buttonShape) ? copy.edited : copy.inherited"
                >
                  {{ copy.shape }}
                </span>
                <div class="studio-color-row">
                  <tact-select
                    id="studio-button-shape"
                    data-testid="studio-button-shape"
                    :model-value="buttonShape"
                    :label="copy.shape"
                    :options="shapeOptions"
                    :ui="selectUi"
                    size="sm"
                    hide-label
                    width="w-full"
                    min-width="0"
                    @update:model-value="
                      $event
                        ? props.editor.set(path.buttonShape, $event)
                        : props.editor.reset(path.buttonShape)
                    "
                  />
                  <tact-button
                    v-if="props.editor.hasOverride(path.buttonShape)"
                    :icon="RotateCcw"
                    :aria-label="copy.reset + ': ' + copy.shape"
                    :title="copy.reset"
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    @click="props.editor.reset(path.buttonShape)"
                  />
                </div>
              </div>
              <div class="studio-control-row">
                <span
                  class="studio-label"
                  :title="props.editor.hasOverride(path.buttonLabel) ? copy.edited : copy.inherited"
                >
                  {{ copy.slot }}
                </span>
                <div class="studio-color-row">
                  <tact-select
                    id="studio-button-slot"
                    data-testid="studio-button-slot"
                    :model-value="slotValue"
                    :label="copy.slot"
                    :options="allSlotOptions"
                    :ui="selectUi"
                    size="sm"
                    hide-label
                    width="w-full"
                    min-width="0"
                    @update:model-value="
                      $event
                        ? props.editor.set(path.buttonLabel, $event)
                        : props.editor.reset(path.buttonLabel)
                    "
                  />
                  <tact-button
                    v-if="props.editor.hasOverride(path.buttonLabel)"
                    :icon="RotateCcw"
                    :aria-label="copy.reset + ': ' + copy.slot"
                    :title="copy.reset"
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    @click="props.editor.reset(path.buttonLabel)"
                  />
                </div>
              </div>
            </div>
          </tact-collapse>
          <tact-collapse
            id="studio-section-surface"
            v-model="sections.surface"
            :summary="copy.surface"
            :ui="collapseUi"
            variant="plain"
            tabindex="-1"
          >
            <theme-inspector
              v-if="sections.surface"
              v-model="inspectorTheme"
              class="studio-legacy"
              tab="surfaces"
              :saved="[]"
              :issues="props.issues"
            />
          </tact-collapse>
          <tact-collapse
            id="studio-section-motion"
            v-model="sections.motion"
            :summary="copy.motion"
            :ui="collapseUi"
            variant="plain"
            tabindex="-1"
          >
            <theme-inspector
              v-if="sections.motion"
              v-model="inspectorTheme"
              class="studio-legacy"
              tab="motion"
              :saved="[]"
              :issues="props.issues"
            />
          </tact-collapse>
        </template>

        <section
          v-if="props.issues.length"
          class="studio-audit"
        >
          <tact-button
            size="xs"
            color="neutral"
            variant="ghost"
            class="studio-audit-toggle"
            :aria-expanded="showIssues"
            @click="showIssues = !showIssues"
          >
            <span>
              {{ copy.audit }}
              <strong>{{ props.issues.length }}</strong>
            </span>
            <tact-icon
              :icon="ChevronDown"
              :size="14"
              aria-hidden="true"
            />
          </tact-button>
          <ul v-if="showIssues">
            <li
              v-for="issue in props.issues"
              :key="issue.id"
            >
              <button
                type="button"
                :title="copy.auditHint"
                @click="focusIssue(issue)"
              >
                <strong>{{ issueText(issue).title }}</strong>
                <span>{{ issueText(issue).detail }}</span>
              </button>
            </li>
          </ul>
        </section>
      </div>
    </tact-scroll-block>
  </section>
</template>

<style scoped>
.studio-controls {
  min-width: 0;
  min-height: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  color: var(--ui-fg);
  background: var(--ui-surface);
}
.studio-controls-head {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  background: var(--ui-surface);
}
.studio-category-bar {
  display: flex;
  align-items: center;
  min-height: 3.25rem;
  padding: 8px 12px;
  border-bottom: 1px solid var(--ui-border-200);
  background: var(--ui-surface);
}
.studio-control-scroll {
  flex: 1 1 0;
  min-height: 0;
  background: var(--ui-bg);
}
.studio-control-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px 12px 12px;
}
.studio-control-body > * {
  flex-shrink: 0;
}
.studio-control-body :deep(.studio-section) {
  flex: none;
  border: 1px solid var(--ui-border-200);
  border-radius: var(--ui-radius-lg);
  background: var(--ui-surface);
  overflow: hidden;
}
.studio-control-body :deep(.studio-section > button:hover) {
  background: color-mix(in srgb, var(--ui-surface-100) 60%, transparent);
}
.studio-control-body :deep(.studio-section > button:focus-visible) {
  outline: 2px solid var(--ui-primary-500);
  outline-offset: -2px;
}
.studio-control-row {
  display: grid;
  grid-template-columns: minmax(84px, 0.78fr) minmax(0, 1.22fr);
  align-items: center;
  min-width: 0;
  gap: 8px;
}
.studio-control-row + .studio-control-row {
  margin-top: 8px;
}
.studio-label {
  color: var(--ui-fg-600);
  min-width: 0;
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1.3;
}
.studio-color-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.studio-field-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.studio-color-row > *,
.studio-field-row > * {
  min-width: 0;
}
.studio-section-stack {
  display: grid;
  gap: 8px;
}
.studio-section-stack .studio-control-row {
  margin-top: 0;
}
.studio-aux-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
}
.studio-hint {
  color: var(--ui-fg-500);
  font-size: 0.6875rem;
  line-height: 1.4;
}
.studio-hint[data-overridden="true"] {
  color: var(--ui-fg-700);
}
.studio-swatch {
  flex: none;
  display: block;
  width: var(--ui-control-h-sm);
  height: var(--ui-control-h-sm);
  border: 1px solid var(--ui-border-300);
  border-radius: var(--ui-input-radius);
  background: var(--studio-swatch);
  cursor: pointer;
  box-shadow: inset 0 0 0 2px var(--ui-surface);
}
.studio-swatch:focus-visible,
.studio-audit li button:focus-visible {
  outline: 2px solid var(--ui-primary-500);
  outline-offset: 2px;
}
.studio-legacy {
  position: static;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  overflow: visible;
}
.studio-legacy :deep([data-reka-scroll-area-root]),
.studio-legacy :deep(.overflow-auto) {
  max-height: none !important;
  overflow: visible !important;
  padding: 0;
}
.studio-legacy :deep([data-reka-scroll-area-viewport]) {
  max-height: none !important;
  overflow: visible !important;
  padding: 0;
}
.studio-legacy :deep([data-reka-scroll-area-scrollbar]),
.studio-legacy :deep([data-orientation="vertical"]) {
  display: none !important;
}
.studio-audit {
  padding-block-start: 6px;
}
.studio-contrast {
  font-variant-numeric: tabular-nums;
}
.studio-audit-toggle {
  width: 100%;
  justify-content: space-between;
}
.studio-audit ul {
  list-style: none;
  margin: 4px 0 0;
  padding: 0;
}
.studio-audit li + li {
  margin-block-start: 4px;
}
.studio-audit li button {
  display: grid;
  gap: 4px;
  width: 100%;
  border: 1px solid var(--ui-border-200);
  border-radius: var(--ui-radius-md);
  padding: 8px;
  text-align: start;
  color: var(--ui-fg);
  font-size: 0.75rem;
  cursor: pointer;
}
.studio-audit li button:hover {
  background: var(--ui-surface-100);
}
.studio-audit li span {
  color: var(--ui-fg-500);
}
</style>
