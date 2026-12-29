import type { Component } from "vue"

export type TabStripRounded = "xs" | "sm" | "md" | "lg" | "full"

export type TabStripSize = "sm" | "md"

export type TabStripVariant = "pill" | "segmented" | "outlined" | "underline" | "subtle"

export interface TabStripOption {
  value: string
  label?: string
  icon?: Component
  badge?: number | string
  dot?: boolean
  title?: string
  ariaLabel?: string
  panelId?: string
  id?: string
  testId?: string
}
