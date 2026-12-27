import type { UiDropdownItem } from "./dropdown.interface"

export interface TactMenubarMenu {
  value: string
  label: string
  disabled?: boolean
  items: readonly UiDropdownItem[]
}
