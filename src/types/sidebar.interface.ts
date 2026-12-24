import type { Component } from "vue"
import type { ButtonRouteLocation } from "./button.type"

export interface SidebarNavChildItem {
  key: string
  label: string
  to?: ButtonRouteLocation
  href?: string
  badge?: number
  active?: boolean
  testId?: string
}

export interface SidebarNavItem {
  key: string
  label: string
  icon?: Component
  to?: ButtonRouteLocation
  href?: string
  badge?: number
  loading?: boolean
  active?: boolean
  testId?: string
  children?: SidebarNavChildItem[]
}
