export type ShellVariant = "sidebar" | "topbar" | "workspace" | "floating"
export type SplitVariant = "start" | "end" | "centered"
export interface ActivityEntry {
  id: string
  title: string
  detail?: string
  time?: string
}
