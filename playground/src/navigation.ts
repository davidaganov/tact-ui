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

export type TopSection = "themes" | "components"
export type ThemeTab = "overview" | "colors" | "typography" | "surfaces" | "motion" | "tokens"

interface NavPage {
  id: string
  label: string
  group: string
  icon: VueComponent
}

export const TOP_NAV: { id: TopSection; label: string; icon: VueComponent }[] = [
  { id: "themes", label: "Themes", icon: Palette },
  { id: "components", label: "Components", icon: Component }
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
      "TactThemeConfigurator",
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
  TactCommandPalette: ["TactCommandPaletteTrigger"],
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
  ...componentSections.flatMap((section) => section.items)
]

export const groups = [...new Set(pages.map((page) => page.group))]
