import type { VNodeChild } from "vue"

export interface MarkdownHeading {
  id: string
  label: string
  depth: number
}
export interface MarkdownCode {
  code: string
  lang: string
  closed: boolean
}
export interface MarkdownLink {
  href: string
  children: VNodeChild[]
}
export interface MarkdownPlugin {
  math?: (formula: string, display: boolean) => VNodeChild
  block?: (block: MarkdownCode) => VNodeChild
}
