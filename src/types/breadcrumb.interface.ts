import type { ButtonRouteLocation } from "./button.type"

export type BreadcrumbVariant = "card" | "plain"

export interface BreadcrumbItem {
  label: string
  to?: ButtonRouteLocation
  disabled?: boolean
}
