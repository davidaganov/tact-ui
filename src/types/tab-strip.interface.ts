import type { Component } from "vue"

export type TabStripRounded = "xs" | "sm" | "md" | "lg" | "full"

export interface TabStripOption {
  value: string
  label: string
  icon?: Component
}
