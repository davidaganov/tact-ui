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
      "UiButton",
      "UiInput",
      "UiTextarea",
      "UiSelect",
      "UiSearchSelect",
      "UiCheckbox",
      "UiSwitch",
      "UiRadioGroup",
      "UiRange",
      "UiPinInput",
      "UiPhoneInput",
      "UiColorPicker",
      "UiDatePicker",
      "UiDateRangePicker",
      "UiTimePicker"
    ]
  },
  {
    group: "Navigation",
    icon: Navigation,
    names: [
      "UiTabStrip",
      "UiPillGroup",
      "BasePillSwitcher",
      "BaseBreadcrumb",
      "BasePagination",
      "BaseSidebar",
      "BaseCommandPalette",
      "UiDropdown",
      "UiLocaleButton"
    ]
  },
  {
    group: "Data & Display",
    icon: Database,
    names: [
      "UiCard",
      "UiTable",
      "UiDataTable",
      "UiAvatar",
      "UiStatusBadge",
      "UiAlert",
      "UiProgressBar",
      "UiSpinner",
      "BaseStatGroup",
      "BaseResourceCard",
      "BaseEmptyState",
      "BaseCollapse",
      "BaseStatusPage",
      "BaseLoadingScreen",
      "BaseOfflineBanner",
      "UiScrollBlock",
      "UiAnimatedNumber",
      "UiReveal",
      "UiTransition"
    ]
  },
  {
    group: "Typography & Headers",
    icon: Type,
    names: ["BasePageHeader", "BaseSectionHeader", "BaseDetailHeader", "HeroSection"]
  },
  {
    group: "Overlays",
    icon: Layers,
    names: [
      "UiDialog",
      "BaseConfirmDialog",
      "BaseUnsavedChangesDialog",
      "BaseOptionPickerDialog",
      "BaseDrawer",
      "UiTooltip",
      "BaseToastContainer"
    ]
  },
  {
    group: "Filters & Media",
    icon: Filter,
    names: [
      "BaseFilterBar",
      "BaseFilterMenu",
      "BaseSortingMenu",
      "BaseImagesPanel",
      "BaseAttachmentPreview"
    ]
  },
  {
    group: "Layouts & Blocks",
    icon: Boxes,
    names: [
      "AppShell",
      "SplitLayout",
      "MetricCard",
      "ActivityFeed",
      "DataToolbar",
      "SettingsRow",
      "FormSection",
      "AuthForm",
      "PricingCard"
    ]
  }
]

const catalogSet = new Set(catalog.map((entry) => entry.name))

export const RELATED_SUBCOMPONENTS: Record<string, string[]> = {
  UiTable: ["UiTableHeader", "UiTableBody", "UiTableRow", "UiTableHead", "UiTableCell"],
  UiRadioGroup: ["UiRadioOption"],
  BaseDrawer: ["BaseDrawerHeader", "BaseDrawerBody", "BaseDrawerActions"],
  BaseSidebar: ["BaseSidebarNavGroup", "BaseSidebarNavItem"],
  BaseToastContainer: ["BaseToastItem"],
  BaseStatGroup: ["BaseStatWidget"],
  BaseFilterMenu: ["BaseFilterMenuField"],
  BaseImagesPanel: [
    "BaseImageItem",
    "BaseImageManagerDialog",
    "BaseImagePreviewDialog",
    "BaseImageUndoOverlay",
    "BaseUploadDropzone"
  ],
  BaseCommandPalette: ["BaseCommandPaletteTrigger"],
  UiLocaleButton: ["UiLocaleFlag"],
  UiDateRangePicker: ["UiDateRangeCalendar"]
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
