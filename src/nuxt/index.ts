/// <reference types="node" />
import { fileURLToPath } from "node:url"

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
  app: ["TactProvider"],
  layouts: ["TactAppShell"],
  blocks: [
    "TactActivityFeed",
    "TactAuthForm",
    "TactDataToolbar",
    "TactFormSection",
    "TactHeroSection",
    "TactMetricCard",
    "TactPricingCard"
  ],
  "blocks/chat": ["TactChatComposer", "TactChatMessage", "TactChatThinkingIndicator"],
  skeleton: ["TactDataTableSkeleton", "TactSkeletonLine"],
  ui: [
    "TactAlert",
    "TactAnimatedNumber",
    "TactAvatar",
    "TactButton",
    "TactCard",
    "TactCheckbox",
    "TactCheckboxGroup",
    "TactColorPicker",
    "TactContainer",
    "TactCopyButton",
    "TactDataTable",
    "TactDatePicker",
    "TactDateRangeCalendar",
    "TactDateRangePicker",
    "TactDialog",
    "TactDivider",
    "TactDropdown",
    "TactForm",
    "TactAccordion",
    "TactCalendar",
    "TactContextMenu",
    "TactDateField",
    "TactEditable",
    "TactListbox",
    "TactSplitter",
    "TactStepper",
    "TactTagGroup",
    "TactTimeField",
    "TactTree",
    "TactAutocomplete",
    "TactColorField",
    "TactColorSwatch",
    "TactColorSwatchPicker",
    "TactDateRangeField",
    "TactHoverCard",
    "TactMonthPicker",
    "TactNavigationMenu",
    "TactTimeRangeField",
    "TactToolbar",
    "TactYearPicker",
    "TactAspectRatio",
    "TactCarousel",
    "TactColorArea",
    "TactColorSlider",
    "TactMenubar",
    "TactRating",
    "TactSliderArea",
    "TactVisuallyHidden",
    "TactYearRangePicker",
    "TactFormField",
    "TactIcon",
    "TactInput",
    "TactKbd",
    "TactMonthRangePicker",
    "TactMultiSelectPopover",
    "TactNumberField",
    "TactPhoneInput",
    "TactPillGroup",
    "TactPinInput",
    "TactHotspot",
    "TactPopover",
    "TactProgressBar",
    "TactProse",
    "TactRadioGroup",
    "TactRadioOption",
    "TactRange",
    "TactResizeHandle",
    "TactReveal",
    "TactScrollBlock",
    "TactSearchSelect",
    "TactSelect",
    "TactSpinner",
    "TactStatusBadge",
    "TactSwitch",
    "TactTabStrip",
    "TactTagsInput",
    "TactTabs",
    "TactTextarea",
    "TactTimePicker",
    "TactTooltip",
    "TactTransition"
  ],
  "ui/table": [
    "TactTable",
    "TactTableBody",
    "TactTableCell",
    "TactTableHead",
    "TactTableHeader",
    "TactTableRow"
  ],
  base: [
    "TactBreadcrumb",
    "TactCollapse",
    "TactTableOfContents",
    "TactCodePreview",
    "TactEmptyState",
    "TactEntityAvatar",
    "TactListGroup",
    "TactListItem",
    "TactLoadingScreen",
    "TactLogo",
    "TactOfflineBanner",
    "TactPageHeader",
    "TactPagination",
    "TactPillSwitcher",
    "TactResourceCard",
    "TactSectionHeader",
    "TactStatusPage",
    "TactThemeConfigurator"
  ],
  "base/command-palette": ["TactCommandPalette", "TactCommandPaletteTrigger"],
  "base/detail": ["TactDetailHeader", "TactDetailSection"],
  "base/dialog": [
    "TactActionSheet",
    "TactAvatarDialog",
    "TactConfirmDialog",
    "TactModal",
    "TactOptionPickerDialog",
    "TactPromptDialog",
    "TactUnsavedChangesDialog"
  ],
  "base/drawer": ["TactDrawer", "TactDrawerActions", "TactDrawerBody", "TactDrawerHeader"],
  "base/filter": ["TactFilterMenu", "TactFilterMenuField", "TactSearchField", "TactSortingMenu"],
  "base/media": [
    "TactAttachmentPreview",
    "TactImageItem",
    "TactImageManagerDialog",
    "TactImagePreviewDialog",
    "TactImagesPanel",
    "TactImageUndoOverlay",
    "TactUploadDropzone"
  ],
  "base/navigation": ["TactMobileTabBar", "TactTopNav"],
  "base/sidebar": ["TactSidebar", "TactSidebarNavGroup", "TactSidebarNavItem"],
  "base/stat": ["TactStatGroup", "TactStatWidget"],
  "base/toast": ["TactToastContainer", "TactToastItem"]
} as const

export const NUXT_COMPONENT_NAMES = Object.values(COMPONENT_FOLDERS).flat()

/** Vue takes `<Transition>` for its own component, so `tact-ui/unprefixed` has another name as well */
export const RENAMED_COMPONENTS: Record<string, string> = { Transition: "MotionTransition" }

export const NUXT_COMPOSABLE_NAMES = [
  "useTheme",
  "runThemeTransition",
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
    prefix = "Tact"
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
          const prefixedName = name.replace(/^Tact/, prefix)
          const pascalName = RENAMED_COMPONENTS[prefixedName] ?? prefixedName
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
