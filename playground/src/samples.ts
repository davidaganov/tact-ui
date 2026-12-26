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
  TactButton: { variant: "solid", color: "primary", size: "md" },
  TactInput: { placeholder: "Enter a name", label: "Name", labelPosition: "above" },
  TactSelect: { options, modelValue: "design", label: "Team" },
  TactTextarea: { label: "Description", placeholder: "Add a note" },
  TactSearchSelect: { options },
  TactMultiSelectPopover: { options, searchable: true, modelValue: ["design"] },
  TactMonthRangePicker: { startMonth: 1, endMonth: 3 },
  TactCopyButton: { value: "npm install tact-ui", label: "Copy command" },
  TactDivider: { label: "or" },
  TactLocaleButton: {
    locales: [
      { value: "en", label: "English" },
      { value: "de", label: "Deutsch" }
    ]
  },
  TactLocaleFlag: { code: "de" },
  TactColorPicker: { modelValue: "#7251b5" },
  TactDatePicker: { modelValue: "2026-08-12" },
  TactDateRangeCalendar: range,
  TactDateRangePicker: range,
  TactTimePicker: { modelValue: "10:30" },
  TactPhoneInput: {
    options: [
      { value: "+49", display: "DE +49" },
      { value: "+33", display: "FR +33" }
    ],
    label: "Phone",
    placeholder: "151 23456789"
  },
  TactIcon: { icon: Star, size: 28 },
  TactRange: { mode: "single", label: "Volume", min: 0, max: 100, modelValue: 60 },
  TactPinInput: { modelValue: "123" },
  TactPillGroup: { options, modelValue: "design" },
  TactTabStrip: { options, modelValue: "design" },
  TactTabs: { options, modelValue: "design" },
  TactCodePreview: { expanded: true },
  TactTableOfContents: {
    label: "On this page",
    items: [
      { id: "overview", label: "Overview" },
      { id: "tokens", label: "Tokens" }
    ]
  },
  TactFormField: { label: "Workspace", hint: "Visible to your team." },
  TactResizeHandle: { orientation: "vertical" },
  TactPromptDialog: {
    title: "Rename project",
    inputLabel: "Project name",
    placeholder: "Orbit"
  },
  TactSwitch: { label: "Notifications", modelValue: true },
  TactCheckbox: { modelValue: true },
  TactTooltip: { content: "Save changes" },
  TactAlert: { title: "Invitation sent", color: "success", variant: "soft" },
  TactDropdown: { items: options },
  TactStatusBadge: { label: "Active", color: "success", variant: "soft" },
  TactDataTable: {
    columns: [
      { key: "label", label: "Team" },
      { key: "value", label: "Key" }
    ],
    rows: options,
    rowKey: "value",
    tableClass: "min-w-0"
  },
  TactRadioOption: { value: "design" },
  TactRadioGroup: { modelValue: "design" },
  TactAvatar: { alt: "Mira" },
  TactScrollBlock: { class: "h-32" },
  TactLogo: { src, alt: "Orbit", link: false },
  TactAvatarDialog: {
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
  TactAttachmentPreview: { name: "Report.pdf" },
  TactImageItem: { item },
  TactImagesPanel: { items: [item] },
  TactImageManagerDialog: { items: [item] },
  TactImagePreviewDialog: { src },
  TactStatWidget: icon,
  TactStatGroup: {
    columns: 3,
    items: [
      { ...icon, key: "projects", label: "Projects", count: 12 },
      { ...icon, key: "members", label: "Members", count: 28 },
      { ...icon, key: "reports", label: "Reports", count: 6 }
    ],
    activeKey: "projects"
  },
  TactToastItem: { toast },
  TactBreadcrumb: { items: [{ label: "Workspace" }, { label: "Team" }] },
  TactPillSwitcher: { items: options, modelValue: "design" },
  TactSortingMenu: { modelValue: { field: "design", order: "asc" }, options },
  TactFilterMenu: {
    modelValue: {},
    fields: [{ key: "team", type: "select", label: "Team", options }]
  },
  TactFilterMenuField: {
    field: { key: "team", type: "select", label: "Team", options },
    draftValues: { team: "design" }
  },
  TactSidebar: { open: true, topOffsetClass: "top-0 h-full" },
  TactTopNav: {
    groups: [
      {
        key: "workspace",
        label: "Workspace",
        items: options.map(({ value, label }) => ({ key: value, label }))
      }
    ]
  },
  TactMobileTabBar: {
    items: [
      { key: "projects", label: "Projects", icon: Star, active: true },
      { key: "reports", label: "Reports", icon: Star, active: false }
    ]
  },
  TactModal: { title: "Project settings" },
  TactActionSheet: { title: "Select a team", items: options },
  TactListGroup: { title: "Recent chats", description: "Synced locally" },
  TactListItem: {
    title: "Design System",
    description: "1,240 messages · 2m ago",
    interactive: true,
    chevron: true
  },
  TactSidebarNavItem: { item: { key: "team", label: "Team" } },
  TactSidebarNavGroup: { label: "Team", count: 2 },
  TactPagination: { page: 2, pageSize: 10, total: 80 },
  TactStatusPage: {
    code: "404",
    statusLabel: "Not found",
    title: "Page unavailable",
    subtitle: "Check the address."
  },
  TactResourceCard: {
    title: "Workspace",
    keyLabel: "PRO",
    description: "Design tokens, components, and shared layouts for your team.",
    icon: Star,
    clickable: true
  },
  TactPageHeader: {
    title: "Overview",
    subtitle: "Track active projects, recent releases, and team metrics."
  },
  TactSectionHeader: { title: "Team activity", subtitle: "Updated 5 minutes ago" },
  TactDetailHeader: { title: "Website redesign", subtitle: "Project started on 12 August" },
  TactCollapse: { summary: "Details" },
  TactOptionPickerDialog: { items: options },
  TactDrawerHeader: { title: "Project details", isMobile: false },
  TactCommandPaletteTrigger: { placeholder: "Search", mobileLabel: "Search", title: "Search" },
  TactConfirmDialog: { title: "Remove project?", confirmText: "Remove" },
  TactEmptyState: { title: "No projects yet" },
  TactAuthForm: { emailLabel: "Email", passwordLabel: "Password", submitLabel: "Sign in" },
  TactMetricCard: { label: "Visitors", value: "8,409", detail: "+18% this week" },
  TactActivityFeed: {
    items: [
      { id: "1", title: "Report shared", time: "Now" },
      { id: "2", title: "Member invited", time: "2h" }
    ]
  },
  TactDataToolbar: { modelValue: "", placeholder: "Search projects" },
  TactFormSection: { title: "Workspace" },
  TactHeroSection: {
    title: "One space for your team",
    description: "Connect projects, people and reports."
  },
  TactPricingCard: { title: "Studio", price: "$24", features: ["Projects", "Weekly reports"] },
  TactProvider: { preset: "bold" },
  TactAnimatedNumber: { value: 1840 },
  TactTransition: { name: "slide-up" },
  TactChatMessage: { role: "assistant", copyText: "Your project is ready.", regeneratable: true },
  TactChatThinkingIndicator: { label: "Thinking…" },
  TactContainer: { size: "sm" }
}
export const slotText: Record<string, string> = {
  TactButton: "Continue",
  TactAlert: "Check your inbox for details.",
  TactCard: "Project overview",
  TactScrollBlock: "Weekly progress · ".repeat(60),
  TactDrawer: "Project details",
  TactDetailSection: "Team workspace",
  TactCollapse: "Additional information",
  TactSidebar: "Overview",
  TactSidebarNavGroup: "Members",
  TactDrawerBody: "Drawer content",
  TactDrawerActions: "Continue",
  TactReveal: "Welcome",
  TactTransition: "Welcome",
  TactKbd: "⌘ K",
  TactPopover: "Popover content",
  TactProse: "Typography for long-form content.",
  TactContainer: "Page content",
  TactModal: "Project settings can be updated here.",
  TactCodePreview: "const theme = resolveUiTheme({ preset: 'native' })",
  TactChatMessage: "Your project is ready."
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
export const isOverlay = (name: string) =>
  name.endsWith("Dialog") || ["TactDrawer", "TactModal", "TactActionSheet"].includes(name)
export const isAnimated = (name: string) =>
  ["TactTransition", "TactReveal", "TactAnimatedNumber"].includes(name)
export const isViewportIsolated = (name: string) =>
  [
    "TactSidebar",
    "TactLoadingScreen",
    "TactOfflineBanner",
    "TactDrawerActions",
    "TactAppShell",
    "TactStatusPage"
  ].includes(name)
export const snippet = (
  name: string,
  values: Record<string, unknown>,
  text: string,
  fullSfc = false
) => {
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
    TactTransition: "<div>" + content + "</div>",
    TactDialog:
      '<DialogTitle>Project settings</DialogTitle><TactButton @click="open = false">Close</TactButton>',
    TactTooltip: "<TactButton>Continue</TactButton>",
    TactPopover: "<template #trigger><TactButton>Open popover</TactButton></template>" + content,
    TactMultiSelectPopover: "<template #trigger><TactButton>Choose teams</TactButton></template>",
    TactProvider: "<TactButton>Continue</TactButton>",
    TactFilterBar:
      '<TactSearchField v-model="query" placeholder="Search projects..." size="md" />\n  ' +
      '<TactSelect v-model="team" label="Team" hide-label size="md" :options="teams" />\n  ' +
      '<template #trailing><TactButton size="md">New project</TactButton></template>',
    TactAppShell:
      '<template #navigation><TactButton variant="soft">Projects</TactButton></template><TactButton>Continue</TactButton>',
    TactSplitLayout: "<template #panel>Orbit Studio</template><TactButton>Continue</TactButton>",
    TactFormSection: '<TactInput label="Name" />',
    TactSettingsRow: '<TactSwitch label="Enabled" />',
    TactRadioGroup:
      '<TactRadioOption value="design">Design</TactRadioOption><TactRadioOption value="dev">Engineering</TactRadioOption>',
    TactRadioOption: "Design"
  }
  const body = slots[name] ?? content
  const overlay = isOverlay(name)
  if (overlay) props.unshift('  v-model="open"')
  if (name === "TactCommandPaletteTrigger") props.push('  @open="open = true"')
  const attributes = props.map((prop) => prop.trim()).join(" ")
  const tag = "<" + name + (attributes ? " " + attributes : "")
  const imports = []
  if (props.some((p) => p.includes("Star"))) imports.push('import { Star } from "@lucide/vue"')
  if (name === "TactDialog") imports.push('import { DialogTitle } from "reka-ui"')
  if (name === "TactDrawerHeader") imports.push('import { DialogRoot } from "reka-ui"')
  if (overlay || name === "TactCommandPaletteTrigger") {
    imports.push('import { ref } from "vue"', "const open = ref(false)")
  }
  if (name === "TactFilterBar") {
    imports.push(
      'import { ref } from "vue"',
      'const query = ref("")',
      'const team = ref("design")',
      "const teams = " + JSON.stringify(options)
    )
  }
  let template = body ? tag + ">" + body + "</" + name + ">" : tag + " />"
  if (overlay) template = '<TactButton @click="open = true">Open preview</TactButton>\n' + template
  if (name === "TactRadioOption") template = "<TactRadioGroup>" + template + "</TactRadioGroup>"
  if (name === "TactDrawerHeader") template = "<DialogRoot>" + template + "</DialogRoot>"
  if (name.startsWith("TactTable") && name !== "TactTableOfContents") {
    const table =
      "<TactTable><TactTableHeader><TactTableRow><TactTableHead>Project</TactTableHead><TactTableHead>Status</TactTableHead></TactTableRow></TactTableHeader><TactTableBody><TactTableRow><TactTableCell>Orbit</TactTableCell><TactTableCell>Active</TactTableCell></TactTableRow></TactTableBody></TactTable>"
    template = table.replaceAll("<" + name + ">", tag + ">").replaceAll("><", ">\n<")
  }
  if (!fullSfc) return template
  const kitComponents = [
    ...new Set(
      [...template.matchAll(/<(?!DialogTitle\b|DialogRoot\b)([A-Z]\w*)\b/g)].map(
        (match) => match[1]
      )
    )
  ]
  imports.unshift(`import { ${kitComponents.join(", ")} } from "tact-ui"`)
  return (
    '<script setup lang="ts">\n' +
    imports.join("\n") +
    "\n</script>\n\n<template>\n" +
    template
      .split("\n")
      .map((line) => "  " + line)
      .join("\n") +
    "\n</template>"
  )
}
