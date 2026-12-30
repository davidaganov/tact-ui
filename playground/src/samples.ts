import type { Entry, Field } from "virtual:pure-catalog"
import { z } from "zod"
import { Star } from "@lucide/vue"
import { diagramSamples } from "./diagramSamples"
import { approval } from "./flowSample"

const sampleSchema = z.object({
  name: z.string().min(2, "Enter at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
  seats: z.coerce.number().min(1, "At least 1 seat").max(50, "Maximum 50 seats")
})

const autoFormSchema = z.object({
  workspace: z.string().min(2, "At least 2 characters").describe("Public workspace name"),
  email: z.string().email("Enter a valid email"),
  seats: z.coerce.number().min(1).max(200),
  plan: z.enum(["starter", "studio", "enterprise"]),
  notifications: z.boolean().optional()
})

const wizardStepOneSchema = z.object({
  workspace: z.string().min(2, "Enter workspace name"),
  email: z.string().email("Enter a valid email")
})

const wizardStepTwoSchema = z.object({
  seats: z.coerce.number().min(1, "At least 1 seat").max(100, "Max 100 seats"),
  plan: z.string().min(1, "Select a plan")
})

const heatmapSampleData: [string, number][] = Array.from({ length: 120 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 0, 1 + i))
  const iso = date.toISOString().slice(0, 10)
  const count = (i * 7 + (i % 5) * 3) % 14
  return [iso, count]
})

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
const item = { name: "TactUI.svg", url: src }
const range = { from: "2026-08-10", to: "2026-08-18" }
const toast = { id: "1", message: "Your changes have been saved.", type: "success" }
export const examples: Record<string, Record<string, unknown>> = {
  TactButton: { color: "primary", variant: "solid", size: "md" },
  TactAreaChart: {
    labels: ["Jun 1", "Jun 3", "Jun 5", "Jun 7", "Jun 9", "Jun 11"],
    series: [
      { key: "desktop", label: "Desktop", color: "primary", data: [220, 410, 195, 385, 440, 395] },
      { key: "mobile", label: "Mobile", color: "secondary", data: [140, 215, 110, 230, 260, 225] }
    ],
    height: "200px",
    showLegend: true,
    exportable: true
  },
  TactBarChart: {
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    series: [
      { key: "sales", label: "Sales", color: "primary", data: [42, 68, 54, 81, 63, 92] },
      { key: "returns", label: "Returns", color: "secondary", data: [12, 18, 15, 22, 16, 24] }
    ],
    height: "200px",
    showLegend: true,
    exportable: true
  },
  TactLineChart: {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    series: [
      { key: "revenue", label: "Revenue", color: "primary", data: [18, 29, 24, 38, 34, 49] },
      { key: "cost", label: "Cost", color: "info", data: [12, 16, 15, 21, 19, 24] }
    ],
    height: "200px",
    showLegend: true,
    exportable: true
  },
  TactChartCanvas: {
    option: {
      xAxis: { type: "category", data: ["Mon", "Tue", "Wed", "Thu", "Fri"] },
      yAxis: { type: "value" },
      series: [{ type: "bar", data: [12, 18, 15, 22, 16] }]
    },
    height: "200px"
  },
  TactDonutChart: {
    data: [
      { name: "Direct", value: 44, color: "primary" },
      { name: "Organic", value: 32, color: "secondary" },
      { name: "Referral", value: 24, color: "info" }
    ],
    height: "200px",
    exportable: true
  },
  TactSparkline: {
    data: [18, 24, 21, 32, 29, 44, 38, 51, 47, 62],
    type: "area",
    color: "primary",
    height: "56px"
  },
  TactHeatmapChart: {
    data: heatmapSampleData,
    range: ["2026-01-01", "2026-04-30"],
    color: "success",
    height: "180px",
    exportable: true
  },
  TactGaugeChart: {
    value: 87,
    min: 0,
    max: 100,
    unit: "%",
    label: "API SLA Uptime",
    color: "primary",
    height: "220px",
    exportable: true
  },
  TactRadarChart: {
    indicators: [
      { name: "Speed", max: 100 },
      { name: "A11y", max: 100 },
      { name: "DX", max: 100 },
      { name: "Bundle", max: 100 },
      { name: "Theming", max: 100 }
    ],
    series: [
      { name: "TactUI", values: [94, 98, 95, 90, 99], color: "primary" },
      { name: "Baseline", values: [72, 68, 75, 65, 60], color: "secondary" }
    ],
    height: "250px",
    exportable: true
  },
  TactFunnelChart: {
    data: [
      { name: "Visitors", value: 1000, color: "primary" },
      { name: "Sign-ups", value: 620, color: "info" },
      { name: "Activated", value: 390, color: "secondary" },
      { name: "Paid", value: 185, color: "success" }
    ],
    height: "240px",
    exportable: true
  },
  TactCodeBlock: {
    filename: "app.vue",
    lang: "vue",
    showLineNumbers: true,
    highlightLines: [2, 6],
    code: '<script setup lang="ts">\nimport { TactButton } from "tact-ui"\nconst ready = true\n</script>\n\n<template>\n  <TactButton :disabled="!ready">Get started</TactButton>\n</template>'
  },
  TactCodeDiff: {
    filename: "theme.ts",
    mode: "split",
    before:
      'export const theme = {\n  preset: "native",\n  radius: "md",\n  density: "comfortable"\n}',
    after:
      'export const theme = {\n  preset: "glass",\n  radius: "lg",\n  density: "comfortable",\n  darkTone: "auto"\n}'
  },
  TactTerminalBlock: {
    packageName: "tact-ui",
    manager: "pnpm",
    title: "Install TactUI"
  },
  TactRichEditor: {
    modelValue:
      '<h2>Release notes</h2><p>Select any text to open the <strong>BubbleMenu</strong>, or type <code>/</code> for commands.</p><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Theme-aware OKLCH tokens</p></li><li data-type="taskItem" data-checked="false"><p>Review Markdown export</p></li></ul><blockquote><p>Keyboard accessible &amp; zero extra peer deps.</p></blockquote>'
  },
  TactDataGrid: {
    pageSize: 4,
    selectable: true,
    expandable: true,
    exportable: true,
    resizable: true,
    searchPlaceholder: "Filter team...",
    columns: [
      { accessorKey: "name", header: "Name" },
      { accessorKey: "role", header: "Role" },
      { accessorKey: "department", header: "Department" },
      { accessorKey: "status", header: "Status" }
    ],
    data: [
      {
        name: "Maya Lin",
        role: "Design Lead",
        department: "Design",
        status: "Active",
        notes: "Leads token architecture and APCA audits."
      },
      {
        name: "Leo Park",
        role: "Frontend",
        department: "Engineering",
        status: "Active",
        notes: "Owns addon bundles and Chromium checks."
      },
      {
        name: "Nora Berg",
        role: "Product",
        department: "Product",
        status: "Review",
        notes: "Coordinating v1.2 roadmap & release docs."
      },
      {
        name: "Sam Rivera",
        role: "QA",
        department: "Quality",
        status: "Active",
        notes: "Maintains Playwright geometry & a11y suite."
      },
      {
        name: "Ira Morgan",
        role: "Accessibility",
        department: "Design",
        status: "Active",
        notes: "Screen reader & keyboard navigation reviews."
      }
    ]
  },
  TactSchemaForm: {
    schema: sampleSchema,
    initialValues: { name: "TactUI Studio", email: "team@tact-ui.dev", seats: 5 }
  },
  TactFormWizard: {
    draftKey: "tact-playground-wizard",
    initialValues: {
      workspace: "TactUI Studio",
      email: "team@tact-ui.dev",
      seats: 8,
      plan: "studio"
    },
    steps: [
      { id: "workspace", title: "Workspace", schema: wizardStepOneSchema },
      { id: "plan", title: "Plan & seats", schema: wizardStepTwoSchema },
      { id: "review", title: "Review" }
    ]
  },
  TactFieldArray: {
    label: "Invoice line items",
    addLabel: "Add line",
    minItems: 1,
    maxItems: 6,
    modelValue: [
      { title: "Design tokens audit", qty: 1, price: 480 },
      { title: "Component addon pack", qty: 2, price: 320 }
    ]
  },
  TactAutoForm: {
    schema: autoFormSchema,
    initialValues: {
      workspace: "TactUI Studio",
      email: "team@tact-ui.dev",
      seats: 12,
      plan: "studio",
      notifications: true
    }
  },
  TactKanbanBoard: {
    modelValue: [
      {
        id: "backlog",
        title: "Backlog",
        color: "neutral",
        cards: [
          {
            id: "k1",
            title: "Design token audit",
            description: "Check APCA contrast across all curated presets.",
            priority: "medium",
            tags: ["Tokens"],
            assignee: "Maya Lin"
          },
          {
            id: "k2",
            title: "Keyboard shortcuts doc",
            priority: "low",
            tags: ["Docs"],
            assignee: "Sam Rivera"
          }
        ]
      },
      {
        id: "in-progress",
        title: "In Progress",
        color: "primary",
        wipLimit: 2,
        cards: [
          {
            id: "k3",
            title: "Ship optional addons",
            description: "Wire forms, kanban, maps, motion, and scheduler.",
            priority: "high",
            tags: ["Release", "DX"],
            assignee: "Leo Park"
          }
        ]
      },
      {
        id: "done",
        title: "Done",
        color: "success",
        cards: [
          {
            id: "k4",
            title: "ECharts theme bridge",
            priority: "medium",
            tags: ["Charts"],
            assignee: "Nora Berg"
          }
        ]
      }
    ]
  },
  TactMap: {
    center: [13.405, 52.52],
    zoom: 12,
    height: "320px",
    cluster: true,
    searchable: true,
    showLayerSwitcher: true,
    showGeolocate: true,
    markers: [
      {
        id: "berlin",
        lng: 13.405,
        lat: 52.52,
        title: "TactUI Berlin HQ",
        description: "Design systems & core team",
        color: "primary"
      },
      {
        id: "mitte",
        lng: 13.388,
        lat: 52.517,
        title: "Brandenburg Studio",
        description: "Accessibility lab & device wall",
        color: "secondary"
      },
      {
        id: "kreuzberg",
        lng: 13.42,
        lat: 52.499,
        title: "Frontend Guild",
        description: "Weekly UI review meetup",
        color: "success"
      }
    ],
    polylines: [
      {
        id: "commute",
        color: "primary",
        coordinates: [
          [13.388, 52.517],
          [13.405, 52.52],
          [13.42, 52.499]
        ]
      }
    ],
    polygons: [
      {
        id: "campus-zone",
        color: "info",
        coordinates: [
          [13.394, 52.525],
          [13.416, 52.525],
          [13.416, 52.512],
          [13.394, 52.512]
        ]
      }
    ]
  },
  TactMotionPresence: {
    show: true,
    preset: "fadeUp",
    duration: "normal",
    hoverLift: true
  },
  TactMotionTabs: {
    modelValue: "design",
    variant: "pill",
    items: [
      {
        value: "design",
        label: "Design",
        badge: "3",
        description: "Shared-element layoutId spring indicator slides smoothly between tabs."
      },
      {
        value: "motion",
        label: "Motion",
        description: "Duration and easing sync with TactUI theme tokens and prefers-reduced-motion."
      },
      {
        value: "tokens",
        label: "Tokens",
        description: "Zero hardcoded colors — works across all built-in and curated themes."
      }
    ]
  },
  TactMotionCard: {
    tilt3d: true,
    spotlight: true,
    hoverLift: true,
    pressScale: true,
    maxTilt: 8
  },
  TactMotionExpandCard: {
    title: "Spring layout morph",
    subtitle: "Click to smoothly expand details",
    badge: "Motion",
    details:
      "Uses motion-v spring layout interpolation so height, padding, and chevron rotate in sync without abrupt jumps.",
    highlights: ["layout spring", "reduced-motion", "theme tokens"]
  },
  TactMotionCounter: {
    value: 12480,
    prefix: "$",
    label: "Monthly recurring revenue",
    duration: 0.75
  },
  TactMotionMarquee: {
    speed: 22,
    pauseOnHover: true,
    gradientFade: true,
    items: [
      { id: "vue", label: "Vue 3.5", meta: "Core" },
      { id: "reka", label: "Reka UI", meta: "Primitives" },
      { id: "echarts", label: "ECharts", meta: "Charts" },
      { id: "shiki", label: "Shiki", meta: "Code" },
      { id: "tiptap", label: "TipTap", meta: "Editor" },
      { id: "tanstack", label: "TanStack Table", meta: "Grid" },
      { id: "maplibre", label: "MapLibre GL", meta: "Maps" },
      { id: "motion", label: "motion-v", meta: "Springs" }
    ]
  },
  TactMotionTextReveal: {
    text: "Craft tactile interfaces with theme-synced motion.",
    by: "word",
    preset: "fadeUp",
    tag: "h2"
  },
  TactMotionScrollProgress: {
    position: "inline",
    height: 4,
    color: "primary",
    showPercent: true
  },
  TactMotionDrawerStack: {
    title: "Inbox stack",
    fanMode: "click",
    modelValue: [
      {
        id: "n1",
        title: "Release v1.2 deployed",
        subtitle: "All 9 optional addons passed Chromium & bundle checks.",
        meta: "Just now",
        color: "success"
      },
      {
        id: "n2",
        title: "APCA contrast verified",
        subtitle: "Every built-in theme scored 100/100 across light and dark.",
        meta: "12m ago",
        color: "primary"
      },
      {
        id: "n3",
        title: "New pull request #48",
        subtitle: "Maya Lin requested your review on scheduler timeline view.",
        meta: "1h ago",
        color: "info"
      },
      {
        id: "n4",
        title: "Weekly digest ready",
        subtitle: "Export CSV or open the analytics dashboard to inspect trends.",
        meta: "3h ago",
        color: "warning"
      }
    ]
  },
  TactMotionScrollReveal: {
    preset: "fadeUp",
    duration: "normal",
    once: false
  },
  TactMotionReorder: {
    axis: "y",
    modelValue: [
      { id: "r1", label: "Define OKLCH tokens", meta: "Core" },
      { id: "r2", label: "Audit APCA contrast", meta: "A11y" },
      { id: "r3", label: "Ship optional addons", meta: "DX" },
      { id: "r4", label: "Publish release notes", meta: "Docs" }
    ]
  },
  TactStaggerList: {
    preset: "fadeUp",
    stagger: 0.06,
    items: [
      { id: "m1", title: "Theme tokens synced", meta: "150ms ease-out" },
      { id: "m2", title: "Reduced motion respected", meta: "prefers-reduced-motion" },
      { id: "m3", title: "Layout transitions enabled", meta: "FLIP animation" }
    ]
  },
  TactHotspot: {
    label: "Theme settings",
    description: "Choose a color preset and preview the changes.",
    pulse: true
  },
  TactDiagram: {
    source: diagramSamples.Flowchart,
    title: "Workflow",
    zoomable: true,
    expandable: true,
    exportable: true
  },
  TactTour: {
    tourId: "studio",
    showProgress: true,
    showSkip: false,
    showDisable: true,
    animated: true,
    duration: 300,
    padding: 4,
    scrollIntoView: true,
    steps: [
      { id: "preview", target: "#tour-preview", title: "Preview", description: "Check your theme." }
    ]
  },
  TactFlowCanvas: {
    ...approval,
    fitOnMount: true,
    preventCycles: true,
    snap: 16,
    grid: "dots",
    animated: true
  },
  TactFlowPalette: { items: approval.palette },
  TactImageCropper: {
    shape: "rect",
    aspectRatio: "free",
    outputWidth: 320,
    outputHeight: 320
  },
  TactVideoPlayer: {
    title: "Big Buck Bunny",
    aspectRatio: "16 / 9"
  },
  TactAudioWaveform: {
    title: "Big Buck Bunny (audio track)",
    variant: "card",
    decodeOnLoad: true,
    showSpeed: true
  },
  TactPdfViewer: {
    title: "TactUI PDF Sample",
    height: "560px",
    zoomMode: "fit-width"
  },
  TactQrCode: {
    value: "https://github.com/davidaganov/tact-ui",
    size: 200,
    level: "M",
    quietZone: 4,
    showDownload: true
  },
  TactQrScanner: {
    mode: "single",
    allowFileUpload: true,
    allowTorch: true
  },
  TactGanttChart: {
    title: "Release v2.0 Plan",
    height: "460px",
    showCriticalPath: true,
    showDependencies: true
  },
  TactModelViewer: {
    alt: "Interactive 3D Cobalt Prism",
    height: "400px",
    autoRotate: true,
    ar: true,
    exposure: 1
  },
  TactConfetti: {
    count: 80,
    spread: 75,
    duration: 2400
  },
  TactMarkdown: {
    headingPrefix: "article-",
    navigation: "right",
    showCodeLanguage: true,
    source:
      "## Release notes\n\n### Search\n\nFind **pages** and ~~folders~~ projects from one place.\n\n> [!TIP]\n> Press `Ctrl K` to search.\n\n### Rollout\n\n- [x] Preview\n- [ ] Publish\n\n```ts\nconst enabled = true\n```"
  },
  TactMarkdownNavigation: {
    source: "## Release notes\n\n### Search\n\nFind projects.\n\n### Rollout\n\nPublish changes.",
    depth: 6
  },
  TactStreamingMarkdown: {
    replayMode: "formatted",
    replaySpeed: 30,
    replayStep: "character",
    source: "Here is the **rollout plan**.\n\n- [x] Review changes\n- [ ] Publish to production",
    finished: true
  },
  TactScheduler: {
    date: "2026-12-28",
    view: "week",
    startHour: 9,
    endHour: 17,
    showNowIndicator: true,
    resources: [
      { id: "studio-a", name: "Studio A", role: "12 seats", color: "primary" },
      { id: "meet-4", name: "Meet #4", role: "6 seats", color: "success" },
      { id: "qa-lab", name: "QA Lab", role: "Devices", color: "warning" }
    ],
    events: [
      {
        id: "e1",
        title: "Design review",
        date: "2026-12-28",
        startHour: 10,
        durationHours: 2,
        color: "primary",
        location: "Studio A",
        resourceId: "studio-a"
      },
      {
        id: "e2",
        title: "Release sync",
        date: "2026-12-28",
        startHour: 13,
        durationHours: 1,
        color: "success",
        location: "Meet #4",
        resourceId: "meet-4"
      },
      {
        id: "e3",
        title: "Accessibility check",
        date: "2026-12-28",
        startHour: 14,
        durationHours: 2,
        color: "warning",
        location: "QA Lab",
        resourceId: "qa-lab"
      },
      {
        id: "e4",
        title: "Sprint demo",
        date: "2026-12-30",
        startHour: 15,
        durationHours: 1,
        color: "info",
        location: "Studio A",
        resourceId: "studio-a"
      }
    ]
  },
  TactAutocomplete: { label: "City", suggestions: ["Berlin", "Paris", "Helsinki"] },
  TactColorField: { label: "Accent color", modelValue: "#7251b5" },
  TactColorSwatch: { label: "Violet", color: "#7251b5" },
  TactColorSwatchPicker: {
    label: "Accent",
    modelValue: "#7251b5",
    options: [
      { value: "#7251b5", label: "Violet" },
      { value: "#387a69", label: "Green" }
    ]
  },
  TactDateRangeField: {
    label: "Dates",
    startLabel: "Start date",
    endLabel: "End date",
    orderError: "End must follow start",
    modelValue: { start: "2026-12-01", end: "2027-01-15" }
  },
  TactTimeRangeField: {
    label: "Hours",
    startLabel: "Opening time",
    endLabel: "Closing time",
    orderError: "End must follow start",
    allowOvernight: true,
    modelValue: { start: "22:00", end: "02:00" }
  },
  TactHoverCard: { label: "Project owner" },
  TactMonthPicker: { label: "Report month", modelValue: "2026-12", minYear: 2025, maxYear: 2028 },
  TactYearPicker: { label: "Report year", modelValue: "2026", minYear: 2025, maxYear: 2028 },
  TactNavigationMenu: {
    label: "Resources",
    groups: [{ label: "Guide", links: [{ label: "Components", href: "#/components" }] }]
  },
  TactToolbar: {
    label: "Formatting",
    items: [
      { value: "bold", label: "Bold" },
      { value: "italic", label: "Italic" }
    ]
  },
  TactAspectRatio: { ratio: 16 / 9 },
  TactVisuallyHidden: { as: "span", feature: "focusable" },
  TactCarousel: {
    label: "Media gallery",
    items: [
      { title: "Workspace overview", caption: "Slide 1" },
      { title: "Token inspector", caption: "Slide 2" },
      { title: "Mobile layout", caption: "Slide 3" }
    ]
  },
  TactColorArea: { label: "Saturation and brightness", modelValue: "#7251b5" },
  TactColorSlider: { label: "Hue", modelValue: "#7251b5" },
  TactMenubar: {
    label: "Editor menu",
    menus: [
      {
        value: "file",
        label: "File",
        items: [
          { value: "new", label: "New file" },
          {
            value: "export",
            label: "Export",
            children: [
              { value: "png", label: "PNG" },
              { value: "svg", label: "SVG" }
            ]
          }
        ]
      },
      {
        value: "edit",
        label: "Edit",
        items: [
          { value: "undo", label: "Undo" },
          { value: "redo", label: "Redo" }
        ]
      }
    ]
  },
  TactRating: { label: "Quality rating", modelValue: 4, max: 5 },
  TactSliderArea: {
    label: "Focal point",
    xLabel: "Horizontal",
    yLabel: "Vertical",
    modelValue: { x: 50, y: 50 }
  },
  TactYearRangePicker: {
    label: "Report years",
    startLabel: "From",
    endLabel: "To",
    orderError: "Start year must be before end year",
    minYear: 2020,
    maxYear: 2030,
    modelValue: { start: "2024", end: "2026" }
  },
  TactInput: { placeholder: "Enter a name", label: "Name", labelPosition: "above" },
  TactSelect: { options, modelValue: "design", label: "Team" },
  TactTextarea: { label: "Description", placeholder: "Add a note" },
  TactSearchSelect: {
    options: [...options, { value: "ops", label: "Operations" }],
    label: "Teams",
    selectedValues: ["design"]
  },
  TactAccordion: {
    items: [
      {
        value: "access",
        label: "Who can view this project?",
        content: "Everyone in the workspace can view shared projects."
      },
      {
        value: "export",
        label: "Can I export the data?",
        content: "Choose Export in the project menu to download a CSV file."
      },
      {
        value: "history",
        label: "How long is history kept?",
        content: "Changes are available for 30 days."
      }
    ],
    modelValue: "access"
  },
  TactCalendar: { modelValue: "2026-08-12" },
  TactContextMenu: {
    label: "Project actions",
    items: [
      { value: "rename", label: "Rename" },
      { value: "move", label: "Move to", children: options },
      { value: "delete", label: "Delete", separatorBefore: true, color: "danger" }
    ]
  },
  TactDateField: { label: "Start date", modelValue: "2026-08-12" },
  TactTimeField: { label: "Start time", modelValue: "10:30" },
  TactEditable: { label: "Project name", modelValue: "Design review" },
  TactListbox: {
    label: "Teams",
    multiple: true,
    modelValue: ["design"],
    options: [...options, { value: "ops", label: "Operations" }]
  },
  TactSplitter: { label: "Resize navigation", collapsible: true, defaultSize: 35 },
  TactStepper: {
    label: "Setup",
    steps: [{ label: "Account" }, { label: "Team" }, { label: "Review" }],
    modelValue: 2
  },
  TactTagGroup: { label: "Filters", modelValue: ["Open", "Assigned to me", "This week"] },
  TactTree: {
    label: "Files",
    items: [
      {
        value: "work",
        label: "Workspace",
        children: [
          { value: "assets", label: "Assets", children: [{ value: "logo", label: "Logo.svg" }] },
          { value: "notes", label: "Notes.md" }
        ]
      },
      { value: "archive", label: "Archive" }
    ],
    modelValue: "notes",
    expanded: ["work"]
  },
  TactMultiSelectPopover: { options, searchable: true, modelValue: ["design"] },
  TactMonthRangePicker: { period: { start: "2026-12", end: "2027-02" } },
  TactCopyButton: { value: "npm install tact-ui", label: "Copy command" },
  TactDivider: { label: "or" },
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
  TactPinInput: { modelValue: "A12", alphanumeric: true },
  TactPillGroup: { options, selectedValues: ["design"] },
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
    placeholder: "TactUI"
  },
  TactSwitch: { label: "Notifications", modelValue: true },
  TactForm: { validationMode: "onSubmit" },
  TactNumberField: { "aria-label": "Hours", modelValue: 3.5, min: 0, max: 24, step: 0.5 },
  TactTagsInput: {
    "aria-label": "Skills",
    modelValue: ["Vue", "Design"],
    placeholder: "Add a skill",
    max: 5
  },
  TactCheckboxGroup: {
    label: "Teams",
    selectAllLabel: "All teams",
    options: [...options, { label: "Operations", value: "ops", disabled: true }],
    modelValue: ["design"]
  },
  TactProgressBar: { value: 65, max: 100, ariaLabel: "Upload" },
  TactCheckbox: { modelValue: true, label: "Notifications" },
  TactTooltip: { content: "Save changes" },
  TactAlert: { title: "Invitation sent", color: "success", variant: "soft" },
  TactDrawer: { mobileHeight: "half" },
  TactDropdown: {
    items: [
      { value: "details", label: "Show details", selection: "checkbox", checked: true },
      { value: "list", label: "List view", selection: "radio", checked: true },
      { value: "grid", label: "Grid view", selection: "radio", checked: false }
    ]
  },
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
  TactScrollBlock: { height: "12rem", virtualCount: 10000, virtualRowHeight: 32 },
  TactLogo: { src, alt: "TactUI", link: false },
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
  TactDetailSection: { title: "Project details" },
  TactCollapse: { summary: "Details" },
  TactOptionPickerDialog: { items: options },
  TactDrawerHeader: { title: "Project details", isMobile: false },
  TactCommandPaletteTrigger: { placeholder: "Search", mobileLabel: "Search", title: "Search" },
  TactConfirmDialog: {
    critical: true,
    subtitle: "This cannot be undone.",
    title: "Remove project?",
    confirmText: "Remove"
  },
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
  TactHoverCard: "Casey Morgan · Project administrator",
  TactContextMenu: "Project notes · Right-click or press Shift+F10",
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
  [
    "TactTransition",
    "TactReveal",
    "TactAnimatedNumber",
    "TactMotionPresence",
    "TactMotionCounter",
    "TactMotionScrollReveal",
    "TactMotionTextReveal",
    "TactStaggerList"
  ].includes(name)
export const isViewportIsolated = (name: string) =>
  [
    "TactSidebar",
    "TactLoadingScreen",
    "TactOfflineBanner",
    "TactDrawerActions",
    "TactAppShell",
    "TactStatusPage"
  ].includes(name)
export const normalizeSelection = (
  name: string,
  values: Record<string, unknown>
): Record<string, unknown> => {
  if (name !== "TactAccordion" && name !== "TactListbox") return values
  const model = values.modelValue
  const selected = Array.isArray(model) ? model : model ? [model] : []
  return { ...values, modelValue: values.multiple ? selected : selected[0] }
}

const exampleModels: Record<string, string[]> = {
  TactFlowCanvas: ["nodes", "edges"],
  TactPillGroup: ["selectedValues"],
  TactSearchSelect: ["selectedValues"],
  TactTree: ["modelValue", "expanded"],
  TactStepper: ["modelValue"],
  TactAccordion: ["modelValue"],
  TactCalendar: ["modelValue"],
  TactDateField: ["modelValue"],
  TactTimeField: ["modelValue"],
  TactEditable: ["modelValue"],
  TactListbox: ["modelValue"],
  TactTagGroup: ["modelValue"]
}

const toJsStringLiteral = (value: string) => {
  if (value.includes("\n")) {
    const safe = value
      .replaceAll("\\", "\\\\")
      .replaceAll("`", "\\`")
      .replaceAll("${", "\\${")
      .replaceAll("</script>", "<\\/script>")
    return "`" + safe + "`"
  }
  return JSON.stringify(value).replaceAll("</script>", "<\\/script>")
}

const isComplexString = (value: string) => /[\n<>"]/.test(value) || value.length > 80

export const snippet = (
  name: string,
  values: Record<string, unknown>,
  text: string,
  fullSfc = false,
  pkg = "tact-ui"
) => {
  const models = fullSfc ? (exampleModels[name] ?? []) : []
  const initial = { ...normalizeSelection(name, values) }
  const trigger = name === "TactHotspot" ? initial.triggerKind : undefined
  if (name === "TactHotspot") delete initial.triggerKind
  const extractedStrings: { varName: string; value: string; isRef: boolean }[] = []

  const props = Object.entries(initial)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => {
      if (models.includes(key))
        return key === "modelValue" ? '  v-model="value"' : "  v-model:" + key + '="' + key + '"'
      if (typeof value === "boolean") {
        return value ? "  " + key : "  :" + key + '="false"'
      }
      if (typeof value === "string") {
        if (isComplexString(value)) {
          const varName = key === "modelValue" ? "content" : key
          extractedStrings.push({ varName, value, isRef: key === "modelValue" })
          return key === "modelValue" ? `  v-model="${varName}"` : `  :${key}="${varName}"`
        }
        return "  " + key + '="' + value.replaceAll("&", "&amp;") + '"'
      }
      if (key === "schema" && (value === sampleSchema || value === autoFormSchema)) {
        return '  :schema="schema"'
      }
      if (key === "steps" && name === "TactFormWizard") {
        return '  :steps="steps"'
      }
      const str =
        JSON.stringify(value, (_, child) => (child === Star ? "__star__" : child))?.replaceAll(
          '"__star__"',
          "Star"
        ) ?? "undefined"
      return "  :" + key + "='" + str.replaceAll("'", "&apos;").replaceAll("<", "&lt;") + "'"
    })
  if (name === "TactMap") props.unshift('  :worker-url="workerUrl"')
  const content = text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")

  const slots: Record<string, string> = {
    TactHotspot:
      trigger === "Text"
        ? '<template #trigger="{ disabled }"><button type="button" :disabled="disabled" class="underline decoration-dotted underline-offset-4">Hint on text</button></template>'
        : trigger === "Button"
          ? '<template #trigger="{ disabled }"><TactButton variant="outline" size="sm" :disabled="disabled">Show hint</TactButton></template>'
          : "",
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
    TactSplitLayout: "<template #panel>TactUI Studio</template><TactButton>Continue</TactButton>",
    TactSplitter:
      '<template #first><div class="p-4">Projects</div></template><template #second><div class="p-4">Project details</div></template>',
    TactFormField: '<TactInput placeholder="TactUI" />',
    TactForm:
      '<TactFormField label="Seats" name="seats" :validate="value => value ? undefined : &quot;Enter a quantity&quot;"><TactNumberField :min="0" /></TactFormField>\n<TactFormField label="Labels" name="tags"><TactTagsInput /></TactFormField>\n<TactFormField name="teams"><TactCheckboxGroup label="Teams" :options=\'[{ "value": "design", "label": "Design" }]\' /></TactFormField>\n<TactButton type="submit">Save</TactButton>\n<TactButton type="reset">Reset</TactButton>',
    TactSchemaForm:
      '<template #default="{ values, errors, setFieldValue }">\n  <TactFormField label="Workspace name" name="name" :error="errors.name"><TactInput :model-value="String(values.name ?? \'\')" @update:model-value="val => setFieldValue(\'name\', val)" /></TactFormField>\n  <TactButton type="submit">Validate &amp; Save</TactButton>\n</template>',
    TactFormWizard:
      '<template #step="{ step, values, errors, setFieldValue }">\n  <TactFormField v-if="step.id === \'workspace\'" label="Workspace" :error="errors.workspace">\n    <TactInput :model-value="String(values.workspace ?? \'\')" @update:model-value="val => setFieldValue(\'workspace\', val)" />\n  </TactFormField>\n</template>',
    TactFieldArray:
      '<template #item="{ item, update }">\n  <TactInput :model-value="String(item.title ?? \'\')" @update:model-value="val => update({ title: val })" />\n</template>',
    TactMotionPresence: '<TactCard class="p-4">Motion synced with --ui-dur</TactCard>',
    TactMotionCard:
      '<p class="text-sm font-semibold">3D tilt &amp; spotlight</p><p class="text-fg-500 mt-1 text-xs">Move your cursor across the card.</p>',
    TactMotionScrollReveal: '<TactCard class="p-4">Reveals smoothly on scroll</TactCard>',
    TactStaggerList: '<template #default="{ item }"><div>{{ item.title }}</div></template>',
    TactFormSection: '<TactInput label="Name" />',
    TactSettingsRow: '<TactSwitch label="Enabled" />',
    TactRadioGroup:
      '<TactRadioOption value="design">Design</TactRadioOption><TactRadioOption value="dev">Engineering</TactRadioOption>',
    TactRadioOption: "Design"
  }
  const body = slots[name] ?? content
  const overlay = isOverlay(name)
  if (overlay || name === "TactTour") props.unshift('  v-model="open"')
  if (name === "TactCommandPaletteTrigger") props.push('  @open="open = true"')
  const attributes = props.map((prop) => prop.trim()).join(" ")
  const tag = "<" + name + (attributes ? " " + attributes : "")
  const imports: string[] = []
  let hasVueRef = false
  const ensureRefImport = () => {
    if (!hasVueRef) {
      imports.push('import { ref } from "vue"')
      hasVueRef = true
    }
  }
  if (models.length) {
    ensureRefImport()
    for (const key of models) {
      if (initial[key] === undefined) continue
      imports.push(
        "const " +
          (key === "modelValue" ? "value" : key) +
          (name === "TactFlowCanvas"
            ? " = ref<" + (key === "nodes" ? "FlowNode" : "FlowEdge") + "[]>("
            : " = ref(") +
          JSON.stringify(initial[key]).replaceAll("<", "\\u003c") +
          ")"
      )
    }
  }
  for (const item of extractedStrings) {
    if (item.isRef) {
      ensureRefImport()
      imports.push(`const ${item.varName} = ref(${toJsStringLiteral(item.value)})`)
    } else {
      imports.push(`const ${item.varName} = ${toJsStringLiteral(item.value)}`)
    }
  }
  if (props.some((p) => p.includes("Star"))) imports.push('import { Star } from "@lucide/vue"')
  if (name === "TactSchemaForm" || name === "TactAutoForm") {
    imports.push(
      'import { z } from "zod"',
      "const schema = z.object({ name: z.string().min(2), email: z.string().email(), seats: z.coerce.number().min(1).max(50) })"
    )
  }
  if (name === "TactFormWizard") {
    imports.push(
      'import { z } from "zod"',
      'const steps = [{ id: "workspace", title: "Workspace", schema: z.object({ workspace: z.string().min(2) }) }, { id: "review", title: "Review" }]'
    )
  }
  if (name === "TactMap") {
    imports.push('import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"')
  }
  if (name === "TactDialog") imports.push('import { DialogTitle } from "reka-ui"')
  if (name === "TactDrawerHeader") imports.push('import { DialogRoot } from "reka-ui"')
  if (overlay || name === "TactTour" || name === "TactCommandPaletteTrigger") {
    ensureRefImport()
    imports.push("const open = ref(false)")
  }
  if (name === "TactFilterBar") {
    ensureRefImport()
    imports.push(
      'const query = ref("")',
      'const team = ref("design")',
      "const teams = " + JSON.stringify(options)
    )
  }
  let template = body
    ? tag + ">\n  " + body.replaceAll("\n", "\n  ") + "\n</" + name + ">"
    : tag + " />"
  if (body && !body.includes("\n") && body.length < 48) {
    template = tag + ">" + body + "</" + name + ">"
  }
  if (name === "TactTour")
    template =
      '<TactButton id="tour-preview" @click="open = true">Start tour</TactButton>\n' + template
  if (overlay) template = '<TactButton @click="open = true">Open preview</TactButton>\n' + template
  if (name === "TactRadioOption") template = "<TactRadioGroup>" + template + "</TactRadioGroup>"
  if (name === "TactDrawerHeader") template = "<DialogRoot>" + template + "</DialogRoot>"
  if (name.startsWith("TactTable") && name !== "TactTableOfContents") {
    const table =
      "<TactTable><TactTableHeader><TactTableRow><TactTableHead>Project</TactTableHead><TactTableHead>Status</TactTableHead></TactTableRow></TactTableHeader><TactTableBody><TactTableRow><TactTableCell>TactUI</TactTableCell><TactTableCell>Active</TactTableCell></TactTableRow></TactTableBody></TactTable>"
    template = table.replaceAll("<" + name + ">", tag + ">").replaceAll("><", ">\n<")
  }
  if (["TactFlowNode", "TactFlowEdge", "TactFlowMinimap"].includes(name)) {
    const graph = JSON.stringify({ nodes: approval.nodes, edges: approval.edges })
    const base = fullSfc
      ? 'v-bind="graph"'
      : ":nodes='" +
        JSON.stringify(approval.nodes) +
        "' :edges='" +
        JSON.stringify(approval.edges) +
        "'"
    if (fullSfc)
      imports.push(
        'import { TactFlowCanvas, type FlowGraph } from "tact-ui/flow"',
        "const graph: FlowGraph = " + graph
      )
    const child =
      name === "TactFlowNode"
        ? '<template #node="{node}"><strong>{{ node.label }}</strong></template>'
        : name === "TactFlowEdge"
          ? '<template #edge="{edge,geometry}"><TactFlowEdge v-bind="geometry" :edge="edge" :stroke-width="3" /></template>'
          : template
    template =
      "<TactFlowCanvas " + base + " fit-on-mount readonly>\n  " + child + "\n</TactFlowCanvas>"
  }
  if (!fullSfc) return template
  const kitComponents = [
    ...new Set(
      [...template.matchAll(/<(?!DialogTitle\b|DialogRoot\b)([A-Z]\w*)\b/g)].map(
        (match) => match[1]
      )
    )
  ]
  const addonPkg = pkg && pkg !== "tact-ui" ? pkg : null
  const coreComponents = addonPkg
    ? kitComponents.filter((c) => c !== name && c !== "TactFlowCanvas")
    : kitComponents
  const importLines: string[] = []
  if (addonPkg && kitComponents.includes(name)) {
    importLines.push(`import { ${name} } from "${addonPkg}"`)
  }
  if (coreComponents.length) {
    importLines.push(`import { ${coreComponents.join(", ")} } from "tact-ui"`)
  }
  if (name === "TactFlowCanvas")
    importLines.push('import type { FlowNode, FlowEdge } from "tact-ui/flow"')
  imports.unshift(...importLines)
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
