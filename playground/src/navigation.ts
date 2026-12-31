import catalog from "virtual:pure-catalog"
import { type Component as VueComponent } from "vue"
import {
  BarChart3,
  Boxes,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  Code2,
  Columns3,
  Component,
  Database,
  FileEdit,
  Filter,
  FormInput,
  Layers,
  LayoutGrid,
  MapPin,
  Navigation,
  Palette,
  PanelsTopLeft,
  Play,
  Sparkles,
  SwatchBook,
  Table2,
  Type
} from "@lucide/vue"

export type TopSection = "themes" | "components" | "figma"
export type ThemeTab = "overview" | "colors" | "typography" | "surfaces" | "motion" | "tokens"

interface NavPage {
  id: string
  label: string
  group: string
  icon: VueComponent
}

export const TOP_NAV: { id: TopSection; label: string; icon: VueComponent }[] = [
  { id: "themes", label: "Themes", icon: Palette },
  { id: "components", label: "Components", icon: Component },
  { id: "figma", label: "Figma", icon: Layers }
]

export const THEME_TABS: { value: ThemeTab; label: string; icon: VueComponent }[] = [
  { value: "overview", label: "Presets", icon: Palette },
  { value: "colors", label: "Colors", icon: SwatchBook },
  { value: "typography", label: "Typography", icon: Type },
  { value: "surfaces", label: "Surfaces", icon: PanelsTopLeft },
  { value: "motion", label: "Motion", icon: Play },
  { value: "tokens", label: "Tokens", icon: Layers }
]

const COMPONENT_CATEGORIES: {
  group: string
  icon: VueComponent
  names: string[]
}[] = [
  {
    group: "Inputs",
    icon: FormInput,
    names: [
      "TactButton",
      "TactInput",
      "TactSelect",
      "TactCheckbox",
      "TactSwitch",
      "TactRadioGroup",
      "TactTextarea",
      "TactNumberField",
      "TactPhoneInput",
      "TactPinInput",
      "TactTagsInput",
      "TactAutocomplete",
      "TactSearchSelect",
      "TactListbox",
      "TactCheckboxGroup",
      "TactEditable",
      "TactRange",
      "TactSliderArea",
      "TactRating",
      "TactForm",
      "TactFormField"
    ]
  },
  {
    group: "Date & Time",
    icon: CalendarDays,
    names: [
      "TactCalendar",
      "TactDatePicker",
      "TactDateRangePicker",
      "TactDateField",
      "TactDateRangeField",
      "TactTimePicker",
      "TactTimeField",
      "TactTimeRangeField",
      "TactMonthPicker",
      "TactMonthRangePicker",
      "TactYearPicker",
      "TactYearRangePicker"
    ]
  },
  {
    group: "Color",
    icon: Palette,
    names: [
      "TactColorPicker",
      "TactColorField",
      "TactColorArea",
      "TactColorSlider",
      "TactColorSwatch",
      "TactColorSwatchPicker"
    ]
  },
  {
    group: "Navigation",
    icon: Navigation,
    names: [
      "TactTabStrip",
      "TactPillGroup",
      "TactPillSwitcher",
      "TactBreadcrumb",
      "TactPagination",
      "TactSidebar",
      "TactTopNav",
      "TactMobileTabBar",
      "TactCommandPalette",
      "TactStepper",
      "TactDropdown",
      "TactMenubar",
      "TactNavigationMenu",
      "TactToolbar"
    ]
  },
  {
    group: "Data & Display",
    icon: Database,
    names: [
      "TactCard",
      "TactListGroup",
      "TactTable",
      "TactDataTable",
      "TactAvatar",
      "TactStatusBadge",
      "TactAlert",
      "TactProgressBar",
      "TactSpinner",
      "TactStatGroup",
      "TactResourceCard",
      "TactEmptyState",
      "TactAccordion",
      "TactTagGroup",
      "TactTree",
      "TactCollapse",
      "TactStatusPage",
      "TactLoadingScreen",
      "TactOfflineBanner",
      "TactScrollBlock",
      "TactAnimatedNumber",
      "TactCopyButton",
      "TactReveal",
      "TactTransition",
      "TactVisuallyHidden"
    ]
  },
  {
    group: "Typography & Headers",
    icon: Type,
    names: [
      "TactPageHeader",
      "TactSectionHeader",
      "TactDetailHeader",
      "TactHeroSection",
      "TactKbd",
      "TactDivider",
      "TactProse"
    ]
  },
  {
    group: "Overlays",
    icon: Layers,
    names: [
      "TactContextMenu",
      "TactDialog",
      "TactConfirmDialog",
      "TactUnsavedChangesDialog",
      "TactOptionPickerDialog",
      "TactDrawer",
      "TactModal",
      "TactActionSheet",
      "TactHoverCard",
      "TactPopover",
      "TactHotspot",
      "TactTooltip",
      "TactToastContainer"
    ]
  },
  {
    group: "Filters & Media",
    icon: Filter,
    names: [
      "TactFilterMenu",
      "TactMultiSelectPopover",
      "TactSortingMenu",
      "TactImagesPanel",
      "TactCarousel",
      "TactAspectRatio",
      "TactAttachmentPreview"
    ]
  },
  {
    group: "Layouts & Blocks",
    icon: Boxes,
    names: [
      "TactAppShell",
      "TactContainer",
      "TactMetricCard",
      "TactActivityFeed",
      "TactDataToolbar",
      "TactSplitter",
      "TactFormSection",
      "TactAuthForm",
      "TactPricingCard",
      "TactChatComposer",
      "TactChatMessage",
      "TactChatThinkingIndicator"
    ]
  }
]

const catalogSet = new Set(catalog.map((entry) => entry.name))

export const RELATED_SUBCOMPONENTS: Record<string, string[]> = {
  TactListGroup: ["TactListItem"],
  TactTable: ["TactTableHeader", "TactTableBody", "TactTableRow", "TactTableHead", "TactTableCell"],
  TactRadioGroup: ["TactRadioOption"],
  TactDrawer: ["TactDrawerHeader", "TactDrawerBody", "TactDrawerActions"],
  TactSidebar: ["TactSidebarNavGroup", "TactSidebarNavItem"],
  TactToastContainer: ["TactToastItem"],
  TactStatGroup: ["TactStatWidget"],
  TactFilterMenu: ["TactFilterMenuField"],
  TactImagesPanel: [
    "TactImageItem",
    "TactImageManagerDialog",
    "TactImagePreviewDialog",
    "TactImageUndoOverlay",
    "TactUploadDropzone"
  ],
  TactDataTable: ["TactDataTableSkeleton"],
  TactFlowCanvas: ["TactFlowNode", "TactFlowEdge", "TactFlowPalette", "TactFlowMinimap"],
  TactDateRangePicker: ["TactDateRangeCalendar"],
  TactAreaChart: ["TactChartCanvas"]
}

const ADDON_CATEGORIES: {
  group: string
  addon: string
  icon: VueComponent
  names: string[]
}[] = [
  {
    group: "Charts",
    addon: "tact-ui/charts",
    icon: BarChart3,
    names: [
      "TactAreaChart",
      "TactBarChart",
      "TactLineChart",
      "TactDonutChart",
      "TactSparkline",
      "TactHeatmapChart",
      "TactGaugeChart",
      "TactRadarChart",
      "TactFunnelChart"
    ]
  },
  {
    group: "Code",
    addon: "tact-ui/code",
    icon: Code2,
    names: ["TactCodeBlock", "TactCodeDiff", "TactTerminalBlock"]
  },
  {
    group: "Editor",
    addon: "tact-ui/editor",
    icon: FileEdit,
    names: ["TactRichEditor"]
  },
  {
    group: "Table Advanced",
    addon: "tact-ui/table",
    icon: Table2,
    names: ["TactDataGrid"]
  },
  {
    group: "Form Advanced",
    addon: "tact-ui/forms",
    icon: ClipboardCheck,
    names: ["TactSchemaForm", "TactFormWizard", "TactFieldArray", "TactAutoForm"]
  },
  {
    group: "Kanban",
    addon: "tact-ui/kanban",
    icon: Columns3,
    names: ["TactKanbanBoard"]
  },
  {
    group: "Maps",
    addon: "tact-ui/maps",
    icon: MapPin,
    names: ["TactMap"]
  },
  {
    group: "Motion",
    addon: "tact-ui/motion",
    icon: Sparkles,
    names: [
      "TactMotionTabs",
      "TactMotionCard",
      "TactMotionExpandCard",
      "TactMotionReorder",
      "TactMotionCounter",
      "TactMotionMarquee",
      "TactMotionTextReveal",
      "TactMotionScrollProgress",
      "TactMotionDrawerStack",
      "TactMotionPresence",
      "TactStaggerList",
      "TactMotionScrollReveal"
    ]
  },
  {
    group: "Diagrams",
    addon: "tact-ui/diagrams",
    icon: Columns3,
    names: ["TactDiagram"]
  },
  {
    group: "Tour",
    addon: "tact-ui/tour",
    icon: FileEdit,
    names: ["TactTour"]
  },
  {
    group: "Flow",
    addon: "tact-ui/flow",
    icon: Columns3,
    names: ["TactFlowCanvas"]
  },
  {
    group: "Media",
    addon: "tact-ui/media",
    icon: Play,
    names: ["TactImageCropper", "TactVideoPlayer", "TactAudioWaveform"]
  },
  {
    group: "PDF",
    addon: "tact-ui/pdf",
    icon: FileEdit,
    names: ["TactPdfViewer"]
  },
  {
    group: "QR",
    addon: "tact-ui/qr",
    icon: Boxes,
    names: ["TactQrCode", "TactQrScanner"]
  },
  {
    group: "Gantt",
    addon: "tact-ui/gantt",
    icon: CalendarRange,
    names: ["TactGanttChart"]
  },
  {
    group: "3D",
    addon: "tact-ui/3d",
    icon: Boxes,
    names: ["TactModelViewer"]
  },
  {
    group: "Confetti",
    addon: "tact-ui/confetti",
    icon: Sparkles,
    names: ["TactConfetti"]
  },
  {
    group: "Markdown",
    addon: "tact-ui/markdown",
    icon: FileEdit,
    names: ["TactMarkdown", "TactMarkdownNavigation", "TactStreamingMarkdown"]
  },
  {
    group: "Scheduler",
    addon: "tact-ui/dates-adv",
    icon: CalendarRange,
    names: ["TactScheduler"]
  }
]

const groupedNames = new Set([
  ...COMPONENT_CATEGORIES.flatMap((category) => category.names),
  ...ADDON_CATEGORIES.flatMap((category) => category.names)
])
const nestedNames = new Set(Object.values(RELATED_SUBCOMPONENTS).flat())
const remaining = catalog.filter(({ name }) => !groupedNames.has(name) && !nestedNames.has(name))
COMPONENT_CATEGORIES.push({
  group: "Utilities",
  icon: Component,
  names: remaining.map(({ name }) => name).sort()
})

const ALL_CATEGORIES: {
  group: string
  addon?: string
  icon: VueComponent
  names: string[]
}[] = [...COMPONENT_CATEGORIES, ...ADDON_CATEGORIES]

export const catalogCategories = ALL_CATEGORIES.map((category) => ({
  group: category.group,
  addon: category.addon,
  icon: category.icon,
  names: category.names.filter((name) => catalogSet.has(name))
})).filter((category) => category.names.length > 0)

export const componentSections = [
  {
    group: "Getting started",
    addon: undefined as string | undefined,
    items: [
      {
        id: "components",
        label: "Overview",
        group: "Getting started",
        icon: LayoutGrid
      }
    ]
  },
  ...ALL_CATEGORIES.map((category) => ({
    group: category.group,
    addon: category.addon,
    items: category.names
      .filter((name) => catalogSet.has(name))
      .map((name) => ({
        id: "component/" + name,
        label: name,
        group: category.group,
        icon: category.icon
      }))
  })).filter((section) => section.items.length > 0)
]

export const pages: NavPage[] = [
  ...THEME_TABS.map((tab) => ({
    id: tab.value === "overview" ? "themes" : "themes/" + tab.value,
    label: tab.value === "overview" ? "Themes" : `Themes · ${tab.label}`,
    group: "Themes",
    icon: tab.icon
  })),
  { id: "figma", label: "Figma", group: "Themes", icon: Layers },
  ...componentSections.flatMap((section) => section.items)
]

export const groups = [...new Set(pages.map((page) => page.group))]

const GROUP_LABELS: Record<string, { en: string; ru: string }> = {
  Themes: { en: "Themes", ru: "Темы" },
  "Getting started": { en: "Getting started", ru: "Обзор" },
  Inputs: { en: "Inputs", ru: "Поля и ввод" },
  "Date & Time": { en: "Date & Time", ru: "Дата и время" },
  Color: { en: "Color", ru: "Цвет" },
  Navigation: { en: "Navigation", ru: "Навигация" },
  "Data & Display": { en: "Data & Display", ru: "Данные и отображение" },
  "Typography & Headers": { en: "Typography & Headers", ru: "Типографика и заголовки" },
  Overlays: { en: "Overlays", ru: "Оверлеи и модалки" },
  "Filters & Media": { en: "Filters & Media", ru: "Фильтры и медиа" },
  "Layouts & Blocks": { en: "Layouts & Blocks", ru: "Лейауты и блоки" },
  Utilities: { en: "Utilities", ru: "Утилиты" },
  Charts: { en: "Charts", ru: "Графики" },
  Code: { en: "Code", ru: "Код" },
  Editor: { en: "Editor", ru: "Редактор" },
  "Table Advanced": { en: "Data Grid", ru: "Таблицы" },
  "Form Advanced": { en: "Forms", ru: "Формы" },
  Kanban: { en: "Kanban", ru: "Канбан" },
  Maps: { en: "Maps", ru: "Карты" },
  Motion: { en: "Motion", ru: "Анимации" },
  Scheduler: { en: "Scheduler", ru: "Планировщик" },
  Markdown: { en: "Markdown", ru: "Markdown" },
  Flow: { en: "Flow", ru: "Графы" },
  Media: { en: "Media", ru: "Медиа" },
  Tour: { en: "Tour", ru: "Онбординг" },
  PDF: { en: "PDF", ru: "PDF" },
  QR: { en: "QR", ru: "QR-коды" },
  Gantt: { en: "Gantt", ru: "Гант" },
  Diagrams: { en: "Diagrams", ru: "Диаграммы" },
  Signature: { en: "Signature", ru: "Подпись" },
  Terminal: { en: "Terminal", ru: "Терминал" },
  JSON: { en: "JSON", ru: "JSON" },
  "Code Editor": { en: "Code Editor", ru: "Редактор кода" },
  Whiteboard: { en: "Whiteboard", ru: "Доска" },
  Spreadsheet: { en: "Spreadsheet", ru: "Электронные таблицы" },
  "3D": { en: "3D", ru: "3D-модели" },
  Confetti: { en: "Confetti", ru: "Конфетти" }
}

export const translateGroupName = (group: string, isRu: boolean): string => {
  const entry = GROUP_LABELS[group]
  if (!entry) return group
  return isRu ? entry.ru : entry.en
}
