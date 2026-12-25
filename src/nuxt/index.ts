export interface TactUiNuxtOptions {
  /** Auto-import all Tact UI components. Defaults to `true`. */
  components?: boolean
  /** Auto-import Tact UI composables and theme helpers. Defaults to `true`. */
  composables?: boolean
  /** Register the SSR-safe `createToast()` Vue plugin automatically. Defaults to `true`. */
  toast?: boolean
  /** Optional component name prefix (e.g. `"Tact"` -> `TactUiButton`). Defaults to `""`. */
  prefix?: string
}

interface NuxtComponentEntry {
  pascalName: string
  kebabName: string
  export: string
  filePath: string
  shortPath: string
  chunkName: string
  prefetch: boolean
  preload: boolean
}

interface NuxtImportPreset {
  from: string
  imports: string[]
}

interface NuxtLike {
  options: {
    build: { transpile: (string | RegExp)[] }
    plugins: (string | { src: string })[]
  }
  hook: (name: string, fn: (...args: unknown[]) => void) => void
}

export const NUXT_COMPONENT_NAMES = [
  "ActivityFeed",
  "AppKitProvider",
  "AppShell",
  "AuthForm",
  "BaseAttachmentPreview",
  "BaseAvatarDialog",
  "BaseBreadcrumb",
  "BaseCollapse",
  "BaseCommandPalette",
  "BaseCommandPaletteTrigger",
  "BaseConfirmDialog",
  "BaseDetailHeader",
  "BaseDetailSection",
  "BaseDrawer",
  "BaseDrawerActions",
  "BaseDrawerBody",
  "BaseDrawerHeader",
  "BaseEmptyState",
  "BaseEntityAvatar",
  "BaseFilterBar",
  "BaseFilterMenu",
  "BaseFilterMenuField",
  "BaseImageItem",
  "BaseImageManagerDialog",
  "BaseImagePreviewDialog",
  "BaseImagesPanel",
  "BaseImageUndoOverlay",
  "BaseLoadingScreen",
  "BaseLogo",
  "BaseOfflineBanner",
  "BaseOptionPickerDialog",
  "BasePageHeader",
  "BasePagination",
  "BasePillSwitcher",
  "BaseResourceCard",
  "BaseSearchField",
  "BaseSectionHeader",
  "BaseSidebar",
  "BaseSidebarNavGroup",
  "BaseSidebarNavItem",
  "BaseSortingMenu",
  "BaseStatGroup",
  "BaseStatusPage",
  "BaseStatWidget",
  "BaseToastContainer",
  "BaseToastItem",
  "BaseUnsavedChangesDialog",
  "BaseUploadDropzone",
  "DataToolbar",
  "FormSection",
  "HeroSection",
  "MetricCard",
  "PricingCard",
  "SettingsRow",
  "SkeletonLine",
  "SplitLayout",
  "UiAlert",
  "UiAnimatedNumber",
  "UiAvatar",
  "UiButton",
  "UiCard",
  "UiCheckbox",
  "UiColorPicker",
  "UiDataTable",
  "UiDataTableSkeleton",
  "UiDatePicker",
  "UiDateRangeCalendar",
  "UiDateRangePicker",
  "UiDialog",
  "UiDropdown",
  "UiIcon",
  "UiInput",
  "UiLocaleButton",
  "UiLocaleFlag",
  "UiPhoneInput",
  "UiPillGroup",
  "UiPinInput",
  "UiProgressBar",
  "UiRadioGroup",
  "UiRadioOption",
  "UiRange",
  "UiReveal",
  "UiScrollBlock",
  "UiSearchSelect",
  "UiSelect",
  "UiSpinner",
  "UiStatusBadge",
  "UiSwitch",
  "UiTable",
  "UiTableBody",
  "UiTableCell",
  "UiTableHead",
  "UiTableHeader",
  "UiTableRow",
  "UiTabStrip",
  "UiTextarea",
  "UiTimePicker",
  "UiTooltip",
  "UiTransition"
] as const

export const NUXT_COMPOSABLE_NAMES = [
  "useTheme",
  "useToast",
  "useUiKitConfig",
  "useUiParts",
  "useDragDrop",
  "useMediaUpload",
  "useDocumentScrollLock",
  "defineUiKitConfig",
  "resolveUiTheme",
  "uiPresets"
] as const

const toKebabCase = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase()

const tactUiModule = (inlineOptions: TactUiNuxtOptions = {}, nuxt: NuxtLike) => {
  const options: Required<TactUiNuxtOptions> = {
    components: inlineOptions.components ?? true,
    composables: inlineOptions.composables ?? true,
    toast: inlineOptions.toast ?? true,
    prefix: inlineOptions.prefix ?? ""
  }

  if (!nuxt.options.build.transpile.includes("tact-ui")) {
    nuxt.options.build.transpile.push("tact-ui")
  }

  if (options.toast) {
    nuxt.options.plugins.push("tact-ui/nuxt/toast-plugin")
  }

  if (options.components) {
    nuxt.hook("components:extend", (rawComponents: unknown) => {
      const components = rawComponents as NuxtComponentEntry[]
      for (const name of NUXT_COMPONENT_NAMES) {
        const pascalName = `${options.prefix}${name}`
        components.push({
          pascalName,
          kebabName: toKebabCase(pascalName),
          export: name,
          filePath: "tact-ui",
          shortPath: "tact-ui",
          chunkName: `tact-ui/${name}`,
          prefetch: false,
          preload: false
        })
      }
    })
  }

  if (options.composables) {
    nuxt.hook("imports:sources", (rawPresets: unknown) => {
      const presets = rawPresets as NuxtImportPreset[]
      presets.push({
        from: "tact-ui",
        imports: [...NUXT_COMPOSABLE_NAMES]
      })
    })
  }
}

tactUiModule.meta = {
  name: "tact-ui",
  configKey: "tactUi"
}

export default tactUiModule
