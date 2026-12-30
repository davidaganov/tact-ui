import type { Plan } from "./schema"

export interface Recipe {
  axes: Record<string, string>
  fill?: string
  border?: string
  radius?: string
  padding?: string
  height?: string
  shadow?: string
  text: string
  ink: string
  mark?: string
  graphic?: {
    width: number
    height: number
    color: string
    fraction?: number
    offset?: number
    ring?: boolean
  }
  indicator?: "switch" | "radio"
  trailing?: string
  title?: string
  leading?: string
  dot?: boolean
  swatch?: string
  accent?: string
  fontSize?: number
  inset?: number
  width?: number
  multiline?: boolean
}
const sizes = ["sm", "md", "lg"]
const states = ["Default", "Hover", "Focus", "Disabled"]
const fields = (select: boolean): Recipe[] =>
  sizes.flatMap((Size) =>
    [...states, "Error"].map((State) => ({
      axes: { Size, State },
      fill: "field-bg",
      border:
        State === "Error"
          ? "danger"
          : State === "Focus"
            ? "primary"
            : State === "Hover"
              ? "border-400"
              : "field-border",
      radius: "input-radius",
      height: "input-height-" + Size,
      padding: "control-px-" + Size,
      text: select ? "Design" : "Project name",
      ink: select ? "fg" : "fg-500",
      trailing: select ? "⌄" : undefined
    }))
  )
export const recipes: Record<string, () => Recipe[]> = {
  Diagram: () => [
    { axes: {}, title: "Workflow", text: "Draft → Review → Publish", ink: "fg", multiline: true }
  ],
  Tour: () => [{ axes: {}, title: "Welcome", text: "1 / 3   Next", ink: "fg", multiline: true }],
  Hotspot: () => [{ axes: {}, text: "●", ink: "primary" }],
  FlowCanvas: () => [
    { axes: {}, title: "Canvas", text: "Request → Review → Publish", ink: "fg", multiline: true }
  ],
  FlowNode: () => [{ axes: {}, title: "Node", text: "Review", ink: "fg", multiline: true }],
  FlowEdge: () => [{ axes: {}, title: "Edge", text: "Approved →", ink: "fg", multiline: true }],
  FlowPalette: () => [
    { axes: {}, title: "Palette", text: "+ Add node", ink: "fg", multiline: true }
  ],
  FlowMinimap: () => [{ axes: {}, title: "Minimap", text: "▢  ▢  ▢", ink: "fg", multiline: true }],
  Markdown: () => [
    {
      axes: {},
      title: "Release notes",
      text: "Search across all projects",
      ink: "fg",
      multiline: true
    }
  ],
  StreamingMarkdown: () => [
    { axes: {}, title: "Assistant", text: "Here is the rollout plan…", ink: "fg", multiline: true }
  ],
  Button: () =>
    ["Solid", "Soft", "Outline", "Ghost", "Link"].flatMap((Variant) =>
      sizes.flatMap((Size) =>
        states.map((State) => {
          const solid = Variant === "Solid"
          return {
            axes: { Variant, Size, State },
            text: "Continue",
            ink: solid ? "primary-on" : "primary-ink",
            fill: solid
              ? State === "Hover"
                ? "primary-hover"
                : "primary"
              : Variant === "Soft" && State === "Hover"
                ? "primary-hover-soft"
                : Variant === "Soft" || (State === "Hover" && Variant !== "Link")
                  ? "primary-light"
                  : undefined,
            border:
              State === "Focus"
                ? solid
                  ? "primary-on"
                  : "primary"
                : Variant === "Outline"
                  ? "primary-300"
                  : undefined,
            height: "button-height-" + Size,
            padding: "control-px-" + Size,
            radius: "button-radius",
            shadow: solid ? "button-shadow" : undefined
          }
        })
      )
    ),
  Input: () => fields(false),
  Checkbox: () =>
    ["Unchecked", "Checked", "Mixed"].flatMap((Value) =>
      states.map((State) => ({
        axes: { Value, State },
        text: "Remember me",
        ink: "fg",
        mark: Value === "Checked" ? "✓" : Value === "Mixed" ? "−" : ""
      }))
    ),
  Select: () => fields(true),
  SearchField: () =>
    fields(false)
      .filter(({ axes }) => axes.State !== "Error")
      .map((row) => ({
        ...row,
        text: "Search projects",
        leading: "⌕",
        width: 280
      })),
  DateField: () =>
    fields(false).map((row) => ({
      ...row,
      text: "08 / 12 / 2026",
      ink: "fg",
      width: 200
    })),
  TimeField: () =>
    fields(false).map((row) => ({
      ...row,
      text: "09 : 30",
      ink: "fg",
      width: 104
    })),
  NumberField: () =>
    fields(false).map((row) => ({
      ...row,
      text: "12",
      leading: "−",
      trailing: "+",
      ink: "fg",
      width: 160
    })),
  PhoneInput: () =>
    fields(true)
      .filter((row) => row.axes.Size === "md")
      .map((row) => ({
        ...row,
        axes: { State: row.axes.State },
        text: "(415) 555-0132",
        leading: "US +1  ⌄",
        trailing: undefined,
        width: 288
      })),
  Textarea: () =>
    fields(false)
      .filter((row) => row.axes.Size === "md")
      .map((row) => ({
        ...row,
        axes: { State: row.axes.State },
        text: "Add a project description",
        height: undefined,
        radius: "radius-field",
        multiline: true,
        width: 320
      })),
  Kbd: () =>
    ["Outline", "Soft"].map((Variant) => ({
      axes: { Variant },
      text: "Ctrl",
      ink: "fg-500",
      radius: "radius-xs",
      fill: Variant === "Outline" ? "surface-100" : "surface-200",
      border: Variant === "Outline" ? "border-200" : undefined,
      fontSize: 11,
      inset: 3
    })),
  StatusBadge: () =>
    ["Soft", "Solid", "Outline", "Dot"].map((Variant) => ({
      axes: { Variant },
      text: "Active",
      radius: "badge-radius",
      inset: 5,
      ink: Variant === "Solid" ? "primary-on" : Variant === "Dot" ? "fg" : "primary-ink",
      fill: Variant === "Soft" ? "primary-light" : Variant === "Solid" ? "primary" : undefined,
      border: Variant === "Outline" ? "primary-300" : undefined,
      dot: Variant === "Dot",
      fontSize: 12
    })),
  Switch: () =>
    ["Off", "On"].flatMap((Value) =>
      states.map((State) => ({
        axes: { Value, State },
        text: "Email notifications",
        ink: "fg",
        indicator: "switch",
        mark: Value === "On" ? "on" : ""
      }))
    ),
  RadioOption: () =>
    ["Unselected", "Selected"].flatMap((Value) =>
      states.map((State) => ({
        axes: { Value, State },
        text: "Standard delivery",
        ink: "fg-700",
        indicator: "radio",
        mark: Value === "Selected" ? "selected" : ""
      }))
    ),
  ProgressBar: () =>
    [
      { Mode: "Determinate", fraction: 0.65, offset: 0 },
      { Mode: "Indeterminate", fraction: 0.32, offset: 0.28 },
      { Mode: "Complete", fraction: 1, offset: 0 }
    ].map(({ Mode, fraction, offset }) => ({
      axes: { Mode },
      text: "",
      ink: "fg",
      graphic: { width: 240, height: 2, color: "primary-100", fraction, offset }
    })),
  SkeletonLine: () =>
    [80, 160, 240].map((width) => ({
      axes: { Width: String(width) },
      text: "",
      ink: "fg",
      radius: "radius-xs",
      graphic: { width, height: 16, color: "surface-200" }
    })),
  Divider: () =>
    [
      { Orientation: "Horizontal", width: 240, height: 1 },
      { Orientation: "Vertical", width: 1, height: 40 }
    ].map(({ Orientation, width, height }) => ({
      axes: { Orientation },
      text: "",
      ink: "fg",
      graphic: { width, height, color: "border-200" }
    })),
  Spinner: () =>
    [24, 40, 64].map((size) => ({
      axes: { SizePx: String(size) },
      text: "",
      ink: "fg",
      graphic: { width: size, height: size, color: "primary-light", ring: true }
    })),
  ColorSwatch: () =>
    ["primary", "secondary", "success", "danger"].map((color) => ({
      axes: { Color: color },
      text: "",
      ink: "fg",
      radius: "input-radius",
      border: "border-200",
      graphic: { width: 24, height: 24, color }
    })),
  ResizeHandle: () =>
    ["Horizontal", "Vertical"].flatMap((Orientation) =>
      states.map((State) => ({
        axes: { Orientation, State },
        text: "",
        ink: "fg",
        graphic: {
          width: Orientation === "Horizontal" ? 192 : 4,
          height: Orientation === "Horizontal" ? 4 : 72,
          color: State === "Focus" ? "primary" : State === "Hover" ? "primary-300" : "border-200"
        }
      }))
    ),
  ColorField: () =>
    states.map((State) => ({
      axes: { State },
      text: "#7856C8",
      ink: "fg",
      fill: "surface",
      swatch: "primary",
      radius: "input-radius",
      padding: "control-inset-md",
      height: "control-h-md",
      border: State === "Focus" ? "primary" : "border-200",
      width: 208
    })),
  Editable: () =>
    [...states, "Editing"].map((State) => ({
      axes: { State },
      text: "Project title",
      ink: "fg",
      trailing: State === "Editing" ? "✓   ×" : "✎",
      fill: State === "Editing" ? "field-bg" : State === "Hover" ? "surface-100" : undefined,
      border: State === "Editing" || State === "Focus" ? "primary" : undefined,
      radius: "button-radius",
      height: "control-h-sm",
      padding: "control-px-sm",
      width: 256
    })),
  CopyButton: () =>
    [...states, "Copied"].map((State) => ({
      axes: { State },
      text: State === "Copied" ? "Copied" : "Copy",
      leading: State === "Copied" ? "✓" : "▢",
      ink: State === "Copied" ? "success-ink" : "fg",
      fill: State === "Hover" ? "surface-100" : undefined,
      border: State === "Focus" ? "primary" : "border-200",
      radius: "button-radius",
      height: "button-height-md",
      padding: "control-px-md"
    })),
  AnimatedNumber: () =>
    [
      { Format: "Integer", text: "12,540" },
      { Format: "Decimal", text: "12,540.80" },
      { Format: "Currency", text: "$12,540.80" }
    ].map(({ Format, text }) => ({
      axes: { Format },
      text,
      ink: "fg",
      fontSize: 24
    })),
  Alert: () =>
    ["primary", "success", "danger"].flatMap((Tone) =>
      ["Soft", "Solid", "Outline", "Accent"].map((Variant) => ({
        axes: { Tone, Variant },
        title:
          Tone === "danger"
            ? "Changes could not be saved"
            : Tone === "success"
              ? "Changes saved"
              : "Update available",
        text:
          Tone === "danger"
            ? "Check your connection and try again."
            : Tone === "success"
              ? "Your team can now see the latest version."
              : "Refresh to load the latest version.",
        ink: Variant === "Solid" ? Tone + "-on" : Tone + "-ink",
        fill: Variant === "Solid" ? Tone : Variant === "Outline" ? undefined : Tone + "-light",
        border: Variant === "Solid" ? undefined : Tone + "-300",
        accent: Variant === "Accent" ? Tone : undefined,
        radius: "alert-radius",
        padding: "card-padding",
        width: 320
      }))
    ),
  OfflineBanner: () => [
    {
      axes: { State: "Default" },
      text: "You are offline. Check your internet connection.",
      ink: "danger-ink",
      fill: "danger-light",
      border: "danger-300",
      leading: "!",
      radius: "card-radius",
      padding: "card-padding",
      inset: 12,
      width: 440
    }
  ],
  ListItem: () =>
    ["Default", "Hover", "Focus", "Disabled"].map((State) => ({
      axes: { State },
      title: "Design system",
      text: "Updated today",
      ink: "fg-500",
      width: 280,
      inset: 8,
      radius: "radius-sm",
      fill: State === "Hover" ? "surface-100" : undefined,
      border: State === "Focus" ? "primary" : undefined
    })),
  ToastItem: () =>
    [
      { Tone: "primary", title: "Update available", text: "A new version is ready." },
      { Tone: "success", title: "Success", text: "Project saved" },
      { Tone: "warning", title: "Connection unstable", text: "We’ll retry in a moment." },
      { Tone: "danger", title: "Save failed", text: "Check your connection and try again." }
    ].flatMap(({ Tone, title, text }) =>
      ["Solid", "Soft", "Surface"].map((Variant) => ({
        axes: { Tone, Variant },
        title,
        text,
        width: 320,
        inset: 12,
        radius: "radius-sm",
        fill: Variant === "Solid" ? Tone : Variant === "Soft" ? Tone + "-light" : "surface",
        ink: Variant === "Solid" ? Tone + "-on" : Variant === "Soft" ? Tone + "-ink" : "fg",
        border: Variant === "Solid" ? undefined : Tone + "-300"
      }))
    ),
  Card: () =>
    ["Flat", "Outlined", "Elevated", "Tinted"].map((Variant) => ({
      axes: { Variant },
      title: "Project overview",
      text: "View activity and recent changes.",
      ink: "fg-500",
      fill: Variant === "Tinted" ? "primary-light" : "card-bg",
      border: Variant === "Outlined" ? "card-border" : undefined,
      radius: "card-radius",
      padding: "card-padding",
      shadow: Variant === "Elevated" ? "card-shadow" : undefined
    }))
}

export function componentRecipeAxes(kind: string): Record<string, string[]> {
  const list = recipes[kind]?.()
  if (!list) return {}
  const map: Record<string, Set<string>> = {}
  for (const { axes } of list) {
    for (const [axis, value] of Object.entries(axes)) {
      if (!map[axis]) map[axis] = new Set()
      map[axis].add(value)
    }
  }
  return Object.fromEntries(
    Object.entries(map)
      .filter(([, set]) => set.size > 1)
      .map(([axis, set]) => [axis, [...set]])
  )
}

export function selectedRecipes(kind: string, plan?: Plan) {
  const overrides = plan?.componentAxes?.[kind]
  return recipes[kind]().filter(({ axes }) => {
    if (!plan) return true
    if (overrides) {
      return Object.entries(axes).every(
        ([axis, value]) => !overrides[axis] || overrides[axis].includes(value)
      )
    }
    return (
      (!axes.Size || plan.sizes.includes(axes.Size)) &&
      (!axes.State ||
        ["Editing", "Copied"].includes(axes.State) ||
        plan.states.includes(axes.State)) &&
      (kind !== "Button" || plan.variants.includes(axes.Variant))
    )
  })
}
