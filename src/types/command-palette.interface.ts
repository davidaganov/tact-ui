import type { Component } from "vue"

export interface CommandPaletteDisplayItem {
  id: string
  title: string
  subtitle?: string
  icon: Component
  badge?: number | string
}

export interface CommandPaletteDisplayGroup<T extends CommandPaletteDisplayItem> {
  category: string
  items: { item: T; index: number }[]
}

export interface CommandPaletteLabels {
  title: string
  description: string
  placeholder: string
  clear: string
  emptyTitle?: string
  emptyDescription?: string
  noResultsTitle: string
  noResultsDescription: string
  hintNavigate: string
  hintSelect: string
  hintClose: string
  itemSingular: string
  itemPlural: string
}
