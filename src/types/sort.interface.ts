import type { SortDirection } from "./table.interface"

export interface SortOption {
  value: string
  label: string
}

export interface SortValue<TOrder extends SortDirection = SortDirection> {
  field: string
  order: TOrder
}
