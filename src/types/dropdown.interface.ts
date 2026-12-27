import type { Component } from "vue"

export type UiDropdownAlign = "start" | "center" | "end"

export type UiDropdownSize = "xs" | "sm" | "md" | "lg"

export type UiDropdownItemColor = "neutral" | "danger"

export interface UiDropdownItem {
  value: string
  label: string
  icon?: Component
  color?: UiDropdownItemColor
  disabled?: boolean
  separatorBefore?: boolean
  type?: "item" | "label"
  selection?: "checkbox" | "radio"
  checked?: boolean
  children?: UiDropdownItem[]
}
