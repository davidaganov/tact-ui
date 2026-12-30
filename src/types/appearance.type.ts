import type { BreadcrumbVariant } from "./breadcrumb.interface"
import type { ButtonSize, ButtonVariant } from "./button.type"
import type { UiDropdownAlign } from "./dropdown.interface"
import type { InputLabelPosition, InputSize, TextareaResize } from "./input.type"
import type { StatusBadgeSize, StatusBadgeVariant } from "./status-badge.type"
import type { TabStripRounded, TabStripSize, TabStripVariant } from "./tab-strip.interface"

export type UiColor =
  | "secondary"
  | (string & Record<never, never>)
  | "primary"
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info"
export type AlertVariant = "soft" | "solid" | "outline" | "accent"
export type CardVariant =
  "flat" | "outlined" | "elevated" | "tinted" | "glass" | "pastel" | "gradient"
export type InputVariant = "outlined" | "filled" | "underlined" | "ghost"
export type SelectVariant = "outlined" | "filled" | "ghost"
export type SwitchSize = "sm" | "md" | "lg"
export type CommandPaletteTriggerVariant = "subtle" | "outline" | "ghost"
export type CommandPaletteSize = "md" | "lg"

export interface UiPartNames {
  DatePicker: "label" | "content" | "error" | "root" | "trigger"
  TimePicker: "label" | "error" | "root" | "trigger"
  ColorPicker: "label" | "trigger" | "content"
  PhoneInput: "root" | "label" | "input" | "content" | "error"
  SearchSelect: "root" | "label" | "error"
  Accordion: "root" | "item" | "trigger" | "content"
  Calendar: "root" | "grid"
  ContextMenu: "root" | "trigger" | "content" | "item"
  DateField: "root" | "segment"
  Editable: "root" | "input" | "actions"
  Listbox: "root" | "item"
  Splitter: "root" | "panel" | "handle"
  Stepper: "root" | "item" | "trigger"
  TagGroup: "root" | "item" | "remove"
  TimeField: "root" | "segment"
  Tree: "root" | "item"
  NumberField: "root" | "input" | "button"
  TagsInput: "root" | "input" | "item" | "remove"
  CheckboxGroup: "root" | "option"
  Checkbox: "indicator" | "root"
  Switch: "root" | "label" | "thumb" | "track"
  Textarea: "error" | "label" | "root" | "input"
  Avatar: "image" | "fallback" | "root"
  Breadcrumb: "root" | "item" | "link" | "current" | "separator"
  CommandPaletteTrigger: "root" | "button" | "icon" | "placeholder" | "shortcut" | "mobileButton"
  TableOfContents: "root" | "rail" | "indicator" | "link" | "active"
  CodePreview: "root" | "actions" | "content" | "fade"
  ScrollBlock: "root" | "viewport" | "thumb"
  Collapse: "root" | "trigger" | "icon" | "content"
  Drawer: "overlay" | "panel" | "body" | "footer"
  CommandPalette: "overlay" | "panel" | "search" | "input" | "results" | "footer"
  Range: "thumb" | "root" | "track" | "range"
  DateRangePicker: "trigger" | "content"
  Card: "root" | "header" | "body" | "footer"
  Button: "root" | "icon" | "label"
  Input: "root" | "label" | "field" | "input" | "error"
  Select: "root" | "label" | "trigger" | "content" | "option" | "indicator" | "error"
  Alert: "root" | "title" | "body" | "icon" | "close"
  StatusBadge: "root" | "dot"
  TabStrip: "root" | "indicator" | "tab"
  Dropdown: "trigger" | "content" | "item" | "label" | "separator"
  DataTable: "root" | "table" | "head" | "row" | "cell" | "mobileRow"
  Dialog: "content" | "overlay"
  AppShell: "root" | "header" | "navigation" | "main" | "aside" | "footer"
  FormSection: "root" | "header" | "body" | "footer"
  DataToolbar: "root" | "search" | "actions"
  MetricCard: "root" | "label" | "value" | "detail"
  ActivityFeed: "root" | "item" | "marker" | "body"
  AuthForm: "root" | "fields" | "submit"
  HeroSection: "root" | "title" | "description" | "actions" | "media"
  PricingCard: "root" | "price" | "features" | "footer"
  ActionSheet: "overlay" | "panel" | "header" | "body" | "item"
  ListGroup: "root" | "title" | "list" | "description"
  ListItem: "root" | "main" | "leading" | "body" | "title" | "description" | "trailing"
  ImageCropper: "root" | "stage" | "toolbar" | "footer"
  VideoPlayer: "root" | "viewport" | "controls" | "chapters"
  AudioWaveform: "root" | "controls" | "waveform" | "meta"
  PdfViewer: "root" | "toolbar" | "sidebar" | "viewport" | "page"
  QrCode: "root" | "frame" | "actions"
  QrScanner: "root" | "viewport" | "controls" | "status"
  GanttChart: "root" | "toolbar" | "sidebar" | "timeline" | "row" | "bar"
  ModelViewer: "root" | "stage" | "controls" | "overlay"
  Confetti: "root" | "canvas"
}
export type UiParts<K extends keyof UiPartNames> = Partial<Record<UiPartNames[K], string>>
interface ComponentOptions {
  Breadcrumb: { variant?: BreadcrumbVariant; highlightCurrent?: boolean }
  CommandPaletteTrigger: { size?: ButtonSize; variant?: CommandPaletteTriggerVariant }
  CommandPalette: { backdrop?: "dim" | "blur"; size?: CommandPaletteSize }
  ScrollBlock: { edgeFade?: boolean }
  Collapse: { variant?: "outlined" | "plain"; muted?: boolean }
  Drawer: { variant?: "floating" | "flush"; backdrop?: "dim" | "blur" }
  Select: { size?: InputSize; variant?: SelectVariant; width?: string }
  TimePicker: { size?: InputSize }
  DatePicker: { size?: InputSize }
  Textarea: { resize?: TextareaResize; rows?: number }
  TabStrip: { variant?: TabStripVariant; rounded?: TabStripRounded; size?: TabStripSize }
  Dropdown: { align?: UiDropdownAlign }
  DateRangePicker: { align?: UiDropdownAlign }
  ColorPicker: { align?: UiDropdownAlign }
  Button: { color?: UiColor; variant?: ButtonVariant; size?: ButtonSize }
  Alert: { color?: UiColor; variant?: AlertVariant }
  StatusBadge: { color?: UiColor; variant?: StatusBadgeVariant; size?: StatusBadgeSize }
  Card: { variant?: CardVariant; color?: UiColor; padding?: boolean; spotlight?: boolean }
  Input: { variant?: InputVariant; size?: InputSize; labelPosition?: InputLabelPosition }
  Dialog: { maxWidth?: string; backdrop?: "dim" | "blur" }
  Switch: { size?: SwitchSize }
}

export type UiComponentDefaults = {
  [K in keyof UiPartNames]?: { ui?: UiParts<K> } & (K extends keyof ComponentOptions
    ? ComponentOptions[K]
    : object)
}
