export type OptionPickerVariant = "simple" | "detailed"

export interface OptionPickerItem {
  value: string | number
  label?: string
  badge?: string
  group?: string
}

export interface OptionPickerGroup<T extends OptionPickerItem = OptionPickerItem> {
  name: string
  items: T[]
}
