export interface TactUiNuxtOptions {
  /** Auto-import all TactUI components. Defaults to `true`. */
  components?: boolean
  /** Auto-import TactUI composables and theme helpers. Defaults to `true`. */
  composables?: boolean
  /** Register the SSR-safe `createToast()` Vue plugin automatically. Defaults to `true`. */
  toast?: boolean
  /** Component name prefix replacing `Tact` (e.g. `""` -> `Button`, `"Ui"` -> `UiButton`). Defaults to `"Tact"`. */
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
  "TactActivityFeed",
  "TactProvider",
  "TactAppShell",
  "TactAuthForm",
  "TactActionSheet",
  "TactAttachmentPreview",
  "TactAvatarDialog",
  "TactBreadcrumb",
  "TactCollapse",
  "TactCommandPalette",
  "TactCommandPaletteTrigger",
  "TactConfirmDialog",
  "TactDetailHeader",
  "TactDetailSection",
  "TactDrawer",
  "TactDrawerActions",
  "TactDrawerBody",
  "TactDrawerHeader",
  "TactEmptyState",
  "TactEntityAvatar",
  "TactFilterBar",
  "TactFilterMenu",
  "TactFilterMenuField",
  "TactImageItem",
  "TactImageManagerDialog",
  "TactImagePreviewDialog",
  "TactImagesPanel",
  "TactImageUndoOverlay",
  "TactLoadingScreen",
  "TactLogo",
  "TactMobileTabBar",
  "TactModal",
  "TactOfflineBanner",
  "TactOptionPickerDialog",
  "TactPageHeader",
  "TactPagination",
  "TactPillSwitcher",
  "TactResourceCard",
  "TactSearchField",
  "TactSectionHeader",
  "TactSidebar",
  "TactSidebarNavGroup",
  "TactSidebarNavItem",
  "TactSortingMenu",
  "TactStatGroup",
  "TactStatusPage",
  "TactThemeConfigurator",
  "TactStatWidget",
  "TactToastContainer",
  "TactToastItem",
  "TactTopNav",
  "TactUnsavedChangesDialog",
  "TactUploadDropzone",
  "TactChatComposer",
  "TactChatMessage",
  "TactChatThinkingIndicator",
  "TactDataToolbar",
  "TactFormSection",
  "TactHeroSection",
  "TactMetricCard",
  "TactPricingCard",
  "TactSettingsRow",
  "TactSkeletonLine",
  "TactSplitLayout",
  "TactAlert",
  "TactAnimatedNumber",
  "TactAvatar",
  "TactButton",
  "TactCard",
  "TactCheckbox",
  "TactColorPicker",
  "TactContainer",
  "TactCopyButton",
  "TactDataTable",
  "TactDataTableSkeleton",
  "TactDatePicker",
  "TactDateRangeCalendar",
  "TactDateRangePicker",
  "TactDialog",
  "TactDivider",
  "TactDropdown",
  "TactIcon",
  "TactInput",
  "TactKbd",
  "TactLocaleButton",
  "TactLocaleFlag",
  "TactMonthRangePicker",
  "TactMultiSelectPopover",
  "TactPhoneInput",
  "TactPillGroup",
  "TactPinInput",
  "TactPopover",
  "TactProgressBar",
  "TactProse",
  "TactRadioGroup",
  "TactRadioOption",
  "TactRange",
  "TactReveal",
  "TactScrollBlock",
  "TactSearchSelect",
  "TactSelect",
  "TactSpinner",
  "TactStatusBadge",
  "TactSwitch",
  "TactTable",
  "TactTableBody",
  "TactTableCell",
  "TactTableHead",
  "TactTableHeader",
  "TactTableRow",
  "TactTabStrip",
  "TactTextarea",
  "TactTimePicker",
  "TactTooltip",
  "TactTransition"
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
    prefix: inlineOptions.prefix ?? "Tact"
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
        const baseName = name.replace(/^Tact/, "")
        const pascalName = `${options.prefix}${baseName}`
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
