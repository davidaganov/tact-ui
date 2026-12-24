import type { Component } from "vue"

export interface StatGroupItem<TKey extends string = string> {
  key: TKey
  label: string
  icon: Component
  count?: number | string
  loading?: boolean
  static?: boolean
  iconBg: string
  iconColor: string
  activeBg?: string
  activeBorder?: string
}
