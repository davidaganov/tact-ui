export interface FilterFieldOption {
  value: string
  label: string
  sublabel?: string
}

export type FilterFieldType =
  "select" | "text" | "search-select" | "number-range" | "checkbox-group" | "date" | "custom"

export interface FilterFieldDefinition {
  key: string
  label: string
  type?: FilterFieldType
  options?: FilterFieldOption[]
  placeholder?: string
  searchPlaceholder?: string
  optionsLoading?: boolean
  /**
   * `search-select` only: show `options` as they are, because the parent filters them in response
   * to `field-search`. Enabled by default for fields that define `optionsLoading`.
   */
  serverFilter?: boolean
  min?: string
  max?: string
  minKey?: string
  maxKey?: string
  minPlaceholder?: string
  maxPlaceholder?: string
  minValue?: number
  maxValue?: number
  step?: number
  defaultValue?: string
}

export type FilterValues = Record<string, string | undefined>
