import catalog from "virtual:pure-catalog"
import { recipes, selectedRecipes } from "../../../figma/recipes"
import { nativeDependencies, type Plan } from "../../../figma/schema"
import type { UiTheme } from "../../../src"
import { catalogCategories, RELATED_SUBCOMPONENTS } from "../navigation"
import { figmaKit } from "./figma"
import { capturePreviews } from "./figmaPreviews"

export const catalogEntries = new Map(catalog.map((e) => [e.name.slice(4), e]))

export const componentGroupMap = new Map<string, string>()
for (const { group, names } of catalogCategories)
  for (const name of names)
    for (const member of [name, ...(RELATED_SUBCOMPONENTS[name] ?? [])])
      componentGroupMap.set(member.slice(4), group)
componentGroupMap.set("AvatarDialog", "Overlays")

export const UNLOCKED_FIGMA_GROUPS = new Set<string>([
  "Inputs",
  "Date & Time",
  "Color",
  "Navigation",
  "Data & Display",
  "Typography & Headers",
  "Overlays",
  "Filters & Media",
  "Utilities",
  "Charts",
  "Code",
  "Editor",
  "Table Advanced",
  "Form Advanced",
  "Kanban",
  "Maps",
  "Motion",
  "Scheduler"
])

export const FIGMA_KIT_CORE_COMPONENTS = new Set<string>([
  // Inputs
  "Button",
  "CopyButton",
  "Input",
  "Textarea",
  "Select",
  "SearchSelect",
  "Autocomplete",
  "SearchField",
  "NumberField",
  "PhoneInput",
  "PinInput",
  "TagsInput",
  "Checkbox",
  "Switch",
  "RadioOption",
  "Range",
  "SliderArea",
  "Rating",
  "Editable",
  "Listbox",
  "FormField",
  // Date & Time
  "Calendar",
  "DateField",
  "DateRangeField",
  "DatePicker",
  "DateRangePicker",
  "TimeField",
  "TimeRangeField",
  "TimePicker",
  "MonthPicker",
  "YearPicker",
  // Color
  "ColorSwatch",
  "ColorSwatchPicker",
  "ColorField",
  "ColorArea",
  "ColorSlider",
  "ColorPicker",
  // Navigation
  "TabStrip",
  "Tabs",
  "PillGroup",
  "PillSwitcher",
  "Breadcrumb",
  "Pagination",
  "Stepper",
  "Dropdown",
  "Menubar",
  "NavigationMenu",
  "Toolbar",
  "Sidebar",
  "TopNav",
  "MobileTabBar",
  "CommandPalette",
  // Data & Display
  "Card",
  "Table",
  "DataTable",
  "Avatar",
  "StatusBadge",
  "TagGroup",
  "Alert",
  "ProgressBar",
  "Spinner",
  "SkeletonLine",
  "Accordion",
  "Tree",
  "ListItem",
  "Kbd",
  "Divider",
  // Overlays
  "Dialog",
  "Drawer",
  "ActionSheet",
  "Popover",
  "HoverCard",
  "ContextMenu",
  "Tooltip",
  "ToastItem",
  // Media & Icons
  "UploadDropzone",
  "Carousel",
  "Icon",
  // Addons — Charts
  "AreaChart",
  "BarChart",
  "LineChart",
  "DonutChart",
  "Sparkline",
  "HeatmapChart",
  "GaugeChart",
  "RadarChart",
  "FunnelChart",
  // Addons — Code
  "CodeBlock",
  "CodeDiff",
  "TerminalBlock",
  // Addons — Editor
  "RichEditor",
  // Addons — Table Advanced
  "DataGrid",
  // Addons — Form Advanced
  "SchemaForm",
  "FormWizard",
  "FieldArray",
  "AutoForm",
  // Addons — Kanban
  "KanbanBoard",
  // Addons — Maps
  "Map",
  // Addons — Motion
  "MotionTabs",
  "MotionCard",
  "MotionExpandCard",
  "MotionReorder",
  "MotionCounter",
  "MotionMarquee",
  "MotionTextReveal",
  "MotionScrollProgress",
  "MotionDrawerStack",
  "MotionPresence",
  "StaggerList",
  "MotionScrollReveal",
  // Addons — Scheduler
  "Scheduler"
])

export const isFigmaGroupUnlocked = (group: string): boolean => UNLOCKED_FIGMA_GROUPS.has(group)

export const isFigmaComponentUnlocked = (name: string): boolean =>
  FIGMA_KIT_CORE_COMPONENTS.has(name) &&
  isFigmaGroupUnlocked(componentGroupMap.get(name) ?? "Utilities")

export const allFigmaComponents = [...catalogEntries.keys()].filter((name) => {
  const group = componentGroupMap.get(name) ?? "Utilities"
  if (group === "Layouts & Blocks") return false
  return isFigmaGroupUnlocked(group) ? FIGMA_KIT_CORE_COMPONENTS.has(name) : true
})

export const orderedGroups = Array.from(
  new Set(allFigmaComponents.map((name) => componentGroupMap.get(name) ?? "Utilities"))
)

export const unlockedFigmaComponents = allFigmaComponents.filter(isFigmaComponentUnlocked)

const ADDON_GROUPS = new Set([
  "Charts",
  "Code",
  "Editor",
  "Table Advanced",
  "Form Advanced",
  "Kanban",
  "Maps",
  "Motion",
  "Scheduler"
])

export const FIGMA_PACKS: Record<string, string[]> = {
  All: unlockedFigmaComponents,
  "Core only": unlockedFigmaComponents.filter(
    (n) => !ADDON_GROUPS.has(componentGroupMap.get(n) ?? "Utilities")
  ),
  Addons: unlockedFigmaComponents.filter((n) =>
    ADDON_GROUPS.has(componentGroupMap.get(n) ?? "Utilities")
  ),
  Essentials: [
    "Button",
    "Input",
    "Select",
    "Checkbox",
    "Switch",
    "Textarea",
    "FormField",
    "Card",
    "Avatar",
    "Dialog",
    "Dropdown",
    "TabStrip"
  ],
  Inputs: unlockedFigmaComponents.filter((n) => componentGroupMap.get(n) === "Inputs"),
  Navigation: unlockedFigmaComponents.filter((n) => componentGroupMap.get(n) === "Navigation"),
  Overlays: unlockedFigmaComponents.filter((n) => componentGroupMap.get(n) === "Overlays")
}

export const isFigmaPackUnlocked = (packKey: string): boolean =>
  (FIGMA_PACKS[packKey] ?? []).every(isFigmaComponentUnlocked)

export const resolveDependencies = (names: readonly string[]): string[] => {
  const seen = new Set(names)
  const deps: string[] = []
  for (const name of names) {
    for (const dep of nativeDependencies[name] ?? []) {
      if (!seen.has(dep)) {
        seen.add(dep)
        deps.push(dep)
      }
    }
  }
  return deps
}

export const countVariants = (names: Iterable<string>, plan: Plan): number => {
  let sum = 0
  for (const n of names) {
    sum += recipes[n] ? selectedRecipes(n, plan).length : 1
  }
  return sum
}

export const formatVariantsLabel = (n: number, ru: boolean): string => {
  if (!ru) return n === 1 ? "1 variant" : `${n} variants`
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return `${n} вариант`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} варианта`
  return `${n} вариантов`
}

export interface FigmaFileOptions {
  mode: Plan["mode"]
  pages: boolean
  examples: boolean
  foundations: boolean
  documentation: boolean
}

export const buildFigmaPlan = (
  selectedNames: readonly string[],
  fileOptions: FigmaFileOptions,
  descriptionsMap: Record<string, string>,
  componentAxes: Record<string, Record<string, string[]>>
): Plan => {
  const deps = resolveDependencies(selectedNames)
  const included = new Set([...selectedNames, ...deps])
  const filteredAxes: Record<string, Record<string, string[]>> = {}
  for (const name of included) {
    if (componentAxes[name] && Object.keys(componentAxes[name]).length) {
      filteredAxes[name] = componentAxes[name]
    }
  }
  return {
    ...fileOptions,
    sizes: ["sm", "md", "lg"],
    states: ["Default", "Hover", "Focus", "Disabled", "Error"],
    variants: ["Solid", "Soft", "Outline", "Ghost", "Link"],
    groups: Object.fromEntries(
      [...included].map((n) => [n, componentGroupMap.get(n) ?? "Utilities"])
    ),
    descriptions: Object.fromEntries(
      [...included].map((n) => [n, descriptionsMap["Tact" + n] ?? ""])
    ),
    ...(Object.keys(filteredAxes).length ? { componentAxes: filteredAxes } : {})
  }
}

export const buildFigmaKitJson = async (
  plan: Plan,
  theme: UiTheme,
  tokenOverrides: Record<string, string> | undefined,
  onProgress?: (n: number) => void
): Promise<string> => {
  const kit = figmaKit(theme, tokenOverrides)
  kit.version = 2
  kit.plan = JSON.parse(JSON.stringify(plan))
  kit.previews = await capturePreviews(kit, theme, onProgress ?? (() => {}))
  return JSON.stringify(kit)
}

export const triggerJsonDownload = (json: string, filename = "tact-figma.json") => {
  const blob = new Blob([json], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
