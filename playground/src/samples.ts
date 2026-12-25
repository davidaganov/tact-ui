import type { Entry, Field } from "virtual:pure-catalog"
import { Star } from "@lucide/vue"

const options = [
  { value: "design", label: "Design" },
  { value: "dev", label: "Engineering" }
]
const icon = {
  icon: Star,
  iconBg: "bg-primary-50",
  iconColor: "text-primary-500",
  label: "Projects",
  count: 12
}
const src =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="120"><rect width="180" height="120" fill="#7658ba"/><circle cx="70" cy="86" r="44" fill="#bab2ff"/><circle cx="134" cy="40" r="24" fill="#ffdf9c"/></svg>'
  )
const item = { name: "Orbit.svg", url: src }
const range = { from: "2026-08-10", to: "2026-08-18" }
const toast = { id: "1", message: "Your changes have been saved.", type: "success" }
export const examples: Record<string, Record<string, unknown>> = {
  UiButton: { variant: "solid", color: "primary", size: "md" },
  UiInput: { placeholder: "Enter a name", label: "Name" },
  UiSelect: { options, modelValue: "design", label: "Team" },
  UiTextarea: { label: "Description", placeholder: "Add a note" },
  UiSearchSelect: { options },
  UiLocaleButton: {
    locales: [
      { value: "en", label: "English" },
      { value: "de", label: "Deutsch" }
    ]
  },
  UiLocaleFlag: { code: "de" },
  UiColorPicker: { modelValue: "#7251b5" },
  UiDatePicker: { modelValue: "2026-08-12" },
  UiDateRangeCalendar: range,
  UiDateRangePicker: range,
  UiTimePicker: { modelValue: "10:30" },
  UiPhoneInput: {
    options: [
      { value: "+49", display: "DE +49" },
      { value: "+33", display: "FR +33" }
    ],
    label: "Phone"
  },
  UiIcon: { icon: Star, size: 28 },
  UiRange: { mode: "single", label: "Volume", min: 0, max: 100, modelValue: 60 },
  UiPinInput: { modelValue: "123" },
  UiPillGroup: { options, modelValue: "design" },
  UiTabStrip: { options, modelValue: "design" },
  UiSwitch: { label: "Notifications", modelValue: true },
  UiCheckbox: { modelValue: true },
  UiTooltip: { content: "Save changes" },
  UiAlert: { title: "Invitation sent", color: "success", variant: "soft" },
  UiDropdown: { items: options },
  UiStatusBadge: { label: "Active", color: "success", variant: "soft" },
  UiDataTable: {
    columns: [
      { key: "label", label: "Team" },
      { key: "value", label: "Key" }
    ],
    rows: options,
    rowKey: "value",
    tableClass: "min-w-0"
  },
  UiRadioOption: { value: "design" },
  UiRadioGroup: { modelValue: "design" },
  UiAvatar: { alt: "Mira" },
  UiScrollBlock: { class: "h-32" },
  BaseLogo: { src, alt: "Orbit", link: false },
  BaseAvatarDialog: {
    userName: "Mira",
    userRole: "Designer",
    labels: {
      title: "Avatar",
      close: "Close",
      emptyHint: "Choose an image",
      remove: "Remove",
      change: "Change",
      upload: "Upload"
    }
  },
  BaseAttachmentPreview: { name: "Report.pdf" },
  BaseImageItem: { item },
  BaseImagesPanel: { items: [item] },
  BaseImageManagerDialog: { items: [item] },
  BaseImagePreviewDialog: { src },
  BaseStatWidget: icon,
  BaseStatGroup: {
    items: [
      { ...icon, key: "projects", label: "Projects", count: 12 },
      { ...icon, key: "members", label: "Members", count: 28 },
      { ...icon, key: "reports", label: "Reports", count: 6 }
    ],
    activeKey: "projects"
  },
  BaseToastItem: { toast },
  BaseBreadcrumb: { items: [{ label: "Workspace" }, { label: "Team" }] },
  BasePillSwitcher: { items: options, modelValue: "design" },
  BaseSortingMenu: { modelValue: { field: "design", order: "asc" }, options },
  BaseFilterMenu: {
    modelValue: {},
    fields: [{ key: "team", type: "select", label: "Team", options }]
  },
  BaseFilterMenuField: {
    field: { key: "team", type: "select", label: "Team", options },
    draftValues: { team: "design" }
  },
  BaseSidebar: { open: true, topOffsetClass: "top-0 h-full" },
  BaseSidebarNavItem: { item: { key: "team", label: "Team" } },
  BaseSidebarNavGroup: { label: "Team", count: 2 },
  BasePagination: { page: 2, pageSize: 10, total: 80 },
  BaseStatusPage: {
    code: "404",
    statusLabel: "Not found",
    title: "Page unavailable",
    subtitle: "Check the address."
  },
  BaseResourceCard: {
    title: "Workspace",
    keyLabel: "PRO",
    description: "Design tokens, components, and shared layouts for your team.",
    icon: Star,
    clickable: true
  },
  BasePageHeader: {
    title: "Overview",
    subtitle: "Track active projects, recent releases, and team metrics."
  },
  BaseSectionHeader: { title: "Team activity", subtitle: "Updated 5 minutes ago" },
  BaseDetailHeader: { title: "Website redesign", subtitle: "Project started on 12 August" },
  BaseCollapse: { summary: "Details" },
  BaseOptionPickerDialog: { items: options },
  BaseDrawerHeader: { title: "Project details", isMobile: false },
  BaseCommandPaletteTrigger: { placeholder: "Search", mobileLabel: "Search", title: "Search" },
  BaseConfirmDialog: { title: "Remove project?", confirmText: "Remove" },
  BaseEmptyState: { title: "No projects yet" },
  AuthForm: { emailLabel: "Email", passwordLabel: "Password", submitLabel: "Sign in" },
  MetricCard: { label: "Visitors", value: "8,409", detail: "+18% this week" },
  ActivityFeed: {
    items: [
      { id: "1", title: "Report shared", time: "Now" },
      { id: "2", title: "Member invited", time: "2h" }
    ]
  },
  DataToolbar: { modelValue: "", placeholder: "Search projects" },
  SettingsRow: { title: "Notifications", description: "Weekly reports" },
  FormSection: { title: "Workspace" },
  HeroSection: {
    title: "One space for your team",
    description: "Connect projects, people and reports."
  },
  PricingCard: { title: "Studio", price: "$24", features: ["Projects", "Weekly reports"] },
  AppKitProvider: { preset: "bold" },
  UiAnimatedNumber: { value: 1840 },
  UiTransition: { name: "slide-up" }
}
export const slotText: Record<string, string> = {
  UiButton: "Continue",
  UiAlert: "Check your inbox for details.",
  UiCard: "Project overview",
  UiScrollBlock: "Weekly progress · ".repeat(60),
  BaseDrawer: "Project details",
  BaseDetailSection: "Team workspace",
  BaseCollapse: "Additional information",
  BaseSidebar: "Overview",
  BaseSidebarNavGroup: "Members",
  BaseDrawerBody: "Drawer content",
  BaseDrawerActions: "Continue",
  UiReveal: "Welcome",
  UiTransition: "Welcome"
}
export const choices = (field: Field) =>
  Array.from(field.type.matchAll(/"([a-zA-Z0-9_-]+)"/g), (match) => match[1])
export const initialValues = (entry: Entry) => {
  const result: Record<string, unknown> = {}
  for (const field of entry.props) {
    if (field.required && field.type === "string")
      result[field.name] = field.name === "title" ? "Overview" : "Example"
    if (field.initial)
      try {
        result[field.name] = JSON.parse(field.initial)
      } catch {
        /*computed default*/
      }
  }
  return { ...result, ...examples[entry.name] }
}
export const isOverlay = (name: string) => name.endsWith("Dialog") || name === "BaseDrawer"
export const isAnimated = (name: string) =>
  ["UiTransition", "UiReveal", "UiAnimatedNumber"].includes(name)
export const isViewportIsolated = (name: string) =>
  [
    "BaseSidebar",
    "BaseLoadingScreen",
    "BaseOfflineBanner",
    "BaseDrawerActions",
    "AppShell",
    "SplitLayout",
    "BaseStatusPage"
  ].includes(name)
export const snippet = (name: string, values: Record<string, unknown>, text: string) => {
  const props = Object.entries(values)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => {
      if (typeof value === "string")
        return (
          "  " +
          key +
          '="' +
          value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;") +
          '"'
        )
      const str =
        JSON.stringify(value, (_, child) => (child === Star ? "__star__" : child))?.replaceAll(
          '"__star__"',
          "Star"
        ) ?? "undefined"
      return "  :" + key + "='" + str.replaceAll("'", "&apos;").replaceAll("<", "&lt;") + "'"
    })
  const content = text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")

  const slots: Record<string, string> = {
    UiTransition: "<div>" + content + "</div>",
    UiDialog:
      '<DialogTitle>Project settings</DialogTitle><UiButton @click="open = false">Close</UiButton>',
    UiTooltip: "<UiButton>Continue</UiButton>",
    AppKitProvider: "<UiButton>Continue</UiButton>",
    AppShell:
      '<template #navigation><UiButton variant="soft">Projects</UiButton></template><UiButton>Continue</UiButton>',
    SplitLayout: "<template #panel>Orbit Studio</template><UiButton>Continue</UiButton>",
    FormSection: '<UiInput label="Name" />',
    SettingsRow: '<UiSwitch label="Enabled" />',
    UiRadioGroup:
      '<UiRadioOption value="design">Design</UiRadioOption><UiRadioOption value="dev">Engineering</UiRadioOption>',
    UiRadioOption: "Design"
  }
  const body = slots[name] ?? content
  const overlay = isOverlay(name)
  if (overlay) props.unshift('  v-model="open"')
  if (name === "BaseCommandPaletteTrigger") props.push('  @open="open = true"')
  const attributes = props.map((prop) => prop.trim()).join(" ")
  const tag = "<" + name + (attributes ? " " + attributes : "")
  const imports = []
  if (props.some((p) => p.includes("Star"))) imports.push('import { Star } from "@lucide/vue"')
  if (name === "UiDialog") imports.push('import { DialogTitle } from "reka-ui"')
  if (name === "BaseDrawerHeader") imports.push('import { DialogRoot } from "reka-ui"')
  if (overlay || name === "BaseCommandPaletteTrigger")
    imports.push('import { ref } from "vue"', "const open = ref(false)")
  const script = imports.length
    ? '<script setup lang="ts">\n' + imports.join("\n") + "\n</script>\n\n"
    : ""
  let template = body ? tag + ">" + body + "</" + name + ">" : tag + " />"
  if (overlay) template = '<UiButton @click="open = true">Open preview</UiButton>\n' + template
  if (name === "UiRadioOption") template = "<UiRadioGroup>" + template + "</UiRadioGroup>"
  if (name === "BaseDrawerHeader") template = "<DialogRoot>" + template + "</DialogRoot>"
  if (name.startsWith("UiTable")) {
    const table =
      "<UiTable><UiTableHeader><UiTableRow><UiTableHead>Project</UiTableHead><UiTableHead>Status</UiTableHead></UiTableRow></UiTableHeader><UiTableBody><UiTableRow><UiTableCell>Orbit</UiTableCell><UiTableCell>Active</UiTableCell></UiTableRow></UiTableBody></UiTable>"
    template = table.replaceAll("<" + name + ">", tag + ">").replaceAll("><", ">\n<")
  }
  return script ? script + "<template>\n" + template + "\n</template>" : template
}
