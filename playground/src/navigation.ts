import catalog from "virtual:pure-catalog"
import { type Component as VueComponent } from "vue"
import {
  Boxes,
  Component,
  Database,
  Filter,
  FormInput,
  Layers,
  LayoutGrid,
  Navigation,
  Palette,
  PanelsTopLeft,
  Play,
  SwatchBook,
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
      "TactTextarea",
      "TactSelect",
      "TactSearchSelect",
      "TactCheckbox",
      "TactSwitch",
      "TactRadioGroup",
      "TactRange",
      "TactPinInput",
      "TactPhoneInput",
      "TactColorPicker",
      "TactDatePicker",
      "TactDateRangePicker",
      "TactMonthRangePicker",
      "TactTimePicker"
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
      "TactDropdown",
      "TactLocaleButton"
    ]
  },
  {
    group: "Data & Display",
    icon: Database,
    names: [
      "TactCard",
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
      "TactCollapse",
      "TactStatusPage",
      "TactLoadingScreen",
      "TactOfflineBanner",
      "TactScrollBlock",
      "TactAnimatedNumber",
      "TactCopyButton",
      "TactReveal",
      "TactTransition"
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
      "TactDialog",
      "TactConfirmDialog",
      "TactUnsavedChangesDialog",
      "TactOptionPickerDialog",
      "TactDrawer",
      "TactModal",
      "TactActionSheet",
      "TactPopover",
      "TactTooltip",
      "TactToastContainer"
    ]
  },
  {
    group: "Filters & Media",
    icon: Filter,
    names: [
      "TactFilterBar",
      "TactFilterMenu",
      "TactMultiSelectPopover",
      "TactSortingMenu",
      "TactImagesPanel",
      "TactAttachmentPreview"
    ]
  },
  {
    group: "Layouts & Blocks",
    icon: Boxes,
    names: [
      "TactAppShell",
      "TactContainer",
      "TactSplitLayout",
      "TactMetricCard",
      "TactActivityFeed",
      "TactDataToolbar",
      "TactSettingsRow",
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
  TactLocaleButton: ["TactLocaleFlag"],
  TactDateRangePicker: ["TactDateRangeCalendar"]
}

export const catalogCategories = COMPONENT_CATEGORIES.map((category) => ({
  group: category.group,
  icon: category.icon,
  names: category.names.filter((name) => catalogSet.has(name))
})).filter((category) => category.names.length > 0)

export const componentSections = [
  {
    group: "Getting started",
    items: [
      {
        id: "components",
        label: "Overview",
        group: "Getting started",
        icon: LayoutGrid
      }
    ]
  },
  ...COMPONENT_CATEGORIES.map((category) => ({
    group: category.group,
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
