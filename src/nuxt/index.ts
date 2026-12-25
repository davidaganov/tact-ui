/// <reference types="node" />
import { fileURLToPath } from "node:url"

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
  /** Nuxt leaves a component without a mode out of `#components` */
  mode: "all"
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
    /** The `tactUi` key of `nuxt.config.ts` */
    tactUi?: TactUiNuxtOptions | false
  }
  hook: (name: string, fn: (...args: unknown[]) => void) => void
}

/** The components of the library by their folder in `components` */
const COMPONENT_FOLDERS = {
  app: ["AppKitProvider"],
  layouts: ["AppShell", "SplitLayout"],
  blocks: [
    "ActivityFeed",
    "AuthForm",
    "DataToolbar",
    "FormSection",
    "HeroSection",
    "MetricCard",
    "PricingCard",
    "SettingsRow"
  ],
  skeleton: ["SkeletonLine", "UiDataTableSkeleton"],
  ui: [
    "UiAlert",
    "UiAnimatedNumber",
    "UiAvatar",
    "UiButton",
    "UiCard",
    "UiCheckbox",
    "UiColorPicker",
    "UiDataTable",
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
    "UiTabStrip",
    "UiTextarea",
    "UiTimePicker",
    "UiTooltip",
    "UiTransition"
  ],
  "ui/table": [
    "UiTable",
    "UiTableBody",
    "UiTableCell",
    "UiTableHead",
    "UiTableHeader",
    "UiTableRow"
  ],
  base: [
    "BaseBreadcrumb",
    "BaseCollapse",
    "BaseEmptyState",
    "BaseEntityAvatar",
    "BaseLoadingScreen",
    "BaseLogo",
    "BaseOfflineBanner",
    "BasePageHeader",
    "BasePagination",
    "BasePillSwitcher",
    "BaseResourceCard",
    "BaseSectionHeader",
    "BaseStatusPage"
  ],
  "base/command-palette": ["BaseCommandPalette", "BaseCommandPaletteTrigger"],
  "base/detail": ["BaseDetailHeader", "BaseDetailSection"],
  "base/dialog": [
    "BaseAvatarDialog",
    "BaseConfirmDialog",
    "BaseOptionPickerDialog",
    "BaseUnsavedChangesDialog"
  ],
  "base/drawer": ["BaseDrawer", "BaseDrawerActions", "BaseDrawerBody", "BaseDrawerHeader"],
  "base/filter": [
    "BaseFilterBar",
    "BaseFilterMenu",
    "BaseFilterMenuField",
    "BaseSearchField",
    "BaseSortingMenu"
  ],
  "base/media": [
    "BaseAttachmentPreview",
    "BaseImageItem",
    "BaseImageManagerDialog",
    "BaseImagePreviewDialog",
    "BaseImagesPanel",
    "BaseImageUndoOverlay",
    "BaseUploadDropzone"
  ],
  "base/sidebar": ["BaseSidebar", "BaseSidebarNavGroup", "BaseSidebarNavItem"],
  "base/stat": ["BaseStatGroup", "BaseStatWidget"],
  "base/toast": ["BaseToastContainer", "BaseToastItem"]
} as const

export const NUXT_COMPONENT_NAMES = Object.values(COMPONENT_FOLDERS).flat()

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

// The address is in a variable, because Vite treats `new URL("…", import.meta.url)` as an asset
const moduleUrl = import.meta.url

// Nuxt loads every component from its own file: with the common entry of the package, a single `Lazy`
// component would load the whole library
const getComponentFile = (folder: string, name: string) =>
  fileURLToPath(new URL(`../components/${folder}/${name}.vue.js`, moduleUrl)).replaceAll("\\", "/")

const tactUiModule = (inlineOptions: TactUiNuxtOptions | undefined, nuxt: NuxtLike) => {
  if (nuxt.options.tactUi === false) return

  // Nuxt passes only the inline options to a module that is not made with `defineNuxtModule`
  const {
    components: withComponents = true,
    composables: withComposables = true,
    toast: withToast = true,
    prefix = ""
  } = { ...nuxt.options.tactUi, ...inlineOptions }

  if (!nuxt.options.build.transpile.includes("tact-ui")) {
    nuxt.options.build.transpile.push("tact-ui")
  }

  if (withToast) {
    nuxt.options.plugins.push("tact-ui/nuxt/toast-plugin")
  }

  if (withComponents) {
    nuxt.hook("components:extend", (rawComponents: unknown) => {
      const components = rawComponents as NuxtComponentEntry[]
      const appNames = new Set(components.map(({ pascalName }) => pascalName))
      for (const [folder, names] of Object.entries(COMPONENT_FOLDERS)) {
        for (const name of names) {
          const pascalName = `${prefix}${name}`
          // A component of the app with the same name wins
          if (appNames.has(pascalName)) continue
          const filePath = getComponentFile(folder, name)
          components.push({
            pascalName,
            kebabName: toKebabCase(pascalName),
            export: "default",
            filePath,
            shortPath: filePath,
            chunkName: `tact-ui/${name}`,
            mode: "all",
            prefetch: false,
            preload: false
          })
        }
      }
    })
  }

  if (withComposables) {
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

// Nuxt asks for the metadata this way, among other things to allow `tactUi` in `nuxt.config.ts`
tactUiModule.getMeta = () => Promise.resolve(tactUiModule.meta)

export default tactUiModule
