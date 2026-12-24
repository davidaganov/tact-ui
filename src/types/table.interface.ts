export type SortDirection = "asc" | "desc"

export type DataTableMobileBreakpoint = "sm" | "md" | "lg"

export type TableColumnAlign = "left" | "center" | "right"

export interface TableColumn {
  key: string
  label: string
  width?: string
  align?: TableColumnAlign
  sortable?: boolean
}

export interface DataTableSort {
  sortBy: string
  sortDirection: SortDirection
}
