import type { Component } from "vue"

export type TabStripRounded = "xs" | "sm" | "md" | "lg" | "full"

export type TabStripSize = "sm" | "md"

export interface TabStripOption {
  value: string
  label: string
  icon?: Component
}
