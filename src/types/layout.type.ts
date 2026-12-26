export type ShellVariant = "sidebar" | "topbar" | "workspace" | "floating" | "mobile"
export interface ActivityEntry {
  id: string
  title: string
  detail?: string
  time?: string
}
