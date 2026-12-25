export interface CatalogField {
  name: string
  type: string
  required: boolean
  initial?: string
}

export interface CatalogEntry {
  name: string
  group: string
  source: string
  props: CatalogField[]
  slots: string[]
  events: string[]
  parts: string[]
}

export const buildCatalog: () => CatalogEntry[]
