export interface CatalogField {
  name: string
  type: string
  required: boolean
  initial?: string
}

export interface CatalogEntry {
  name: string
  group: string
  pkg?: string
  source: string
  props: CatalogField[]
  slots: string[]
  events: string[]
  methods: string[]
  dataAttributes: string[]
  cssTokens: string[]
  parts: string[]
}

export const buildCatalog: (options?: { includeAddons?: boolean }) => CatalogEntry[]
export const buildPlaygroundCatalog: () => CatalogEntry[]
