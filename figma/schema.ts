export type Color = { r: number; g: number; b: number; a: number }
export interface PreviewLayer {
  clip?: boolean
  parent?: number
  layout?: {
    direction: "HORIZONTAL" | "VERTICAL"
    gap: number
    padding: [number, number, number, number]
    align: "MIN" | "CENTER" | "MAX"
  }
  svg?: string
  name: string
  x: number
  y: number
  width: number
  height: number
  radius: number
  fill?: string
  stroke?: string
  text?: string
  fontSize?: number
}
export interface Plan {
  groups: Record<string, string>
  descriptions: Record<string, string>
  mode: "Light" | "Dark" | "Both"
  pages: boolean
  examples: boolean
  foundations: boolean
  documentation: boolean
  sizes: string[]
  states: string[]
  variants: string[]
  componentAxes?: Record<string, Record<string, string[]>>
}
export interface Kit {
  plan?: Plan
  previews?: Record<
    string,
    { width: number; height: number; layers: PreviewLayer[]; interactive?: boolean }
  >
  version: 1 | 2
  preset: string
  colors: Record<string, [Color, Color]>
  numbers: Record<string, number>
  fonts: { body: string; display: string }
  shadows: Record<string, { x: number; y: number; blur: number; spread: number; color: Color }>
}

export const nativeDependencies: Record<string, readonly string[]> = {
  ColorSwatchPicker: ["ColorSwatch"],
  ColorPicker: ["ColorArea", "ColorSlider", "ColorField", "ColorSwatchPicker", "ColorSwatch"],
  Drawer: ["DrawerHeader", "DrawerBody", "DrawerActions", "Button"],
  DrawerActions: ["Button"],
  Modal: ["Button"],
  ActionSheet: ["Button"],
  OptionPickerDialog: ["Button"],
  ConfirmDialog: ["Button"],
  UnsavedChangesDialog: ["Button"],
  PromptDialog: ["Button", "Input"],
  AvatarDialog: ["Button", "Avatar", "Dialog"],
  ToastContainer: ["ToastItem"],
  LoadingScreen: ["Spinner"],
  HeroSection: ["Button"],
  PricingCard: ["Button"],
  PageHeader: ["Button"],
  DetailHeader: ["Button"],
  EmptyState: ["Button"],
  RadioGroup: ["RadioOption"],
  CheckboxGroup: ["Checkbox"],
  CommandPaletteTrigger: ["Kbd"],
  TagsInput: ["TagGroup"],
  EntityAvatar: ["Avatar"],
  FormField: ["Input"],
  FormSection: ["FormField", "Input"],
  Form: ["FormSection", "FormField", "Input", "Button"],
  AuthForm: ["FormField", "Input", "Button", "Checkbox"],
  ChatComposer: ["Button"],
  ImagesPanel: ["ImageItem", "UploadDropzone", "Button"],
  ImageManagerDialog: ["ImagesPanel", "ImageItem", "UploadDropzone", "Button"],
  UploadDropzone: ["Button"],
  AttachmentPreview: ["Button"],
  ImageUndoOverlay: ["Button"],
  Provider: ["Button"],
  DataToolbar: ["SearchField", "FilterMenu", "SortingMenu"],
  StatusPage: ["Button"],
  Toolbar: ["Button"],
  ListGroup: ["ListItem"],
  Splitter: ["ResizeHandle"],
  AppShell: ["TopNav", "Sidebar", "SidebarNavGroup", "SidebarNavItem", "PageHeader", "Button"],
  SidebarNavGroup: ["SidebarNavItem"],
  Sidebar: ["SidebarNavGroup", "SidebarNavItem"],
  StatGroup: ["StatWidget"],
  DataTableSkeleton: ["SkeletonLine"],
  TableRow: ["TableCell"],
  TableHeader: ["TableHead"],
  TableBody: ["TableRow", "TableCell"],
  Table: ["TableHeader", "TableBody", "TableRow", "TableHead", "TableCell"],
  DataTable: ["Table", "TableHeader", "TableBody", "TableRow", "TableHead", "TableCell"],
  TimePicker: ["TimeField"],
  DatePicker: ["DateField", "Calendar"],
  DateRangePicker: ["DateField", "DateRangeCalendar"],
  DateRangeField: ["DateField"],
  TimeRangeField: ["TimeField"]
}
