import type { Component } from "vue"

export type UiDropdownAlign = "start" | "center" | "end"

export type UiDropdownItemVariant = "default" | "danger"

export interface UiDropdownItem {
  value: string
  label: string
  icon?: Component
  variant?: UiDropdownItemVariant
  disabled?: boolean
  separatorBefore?: boolean
  type?: "item" | "label"
  checked?: boolean
}
