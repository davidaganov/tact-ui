/// <reference types="vite/client" />

declare module "virtual:pure-catalog" {
  export interface Field {
    name: string
    type: string
    required: boolean
    initial?: string
  }
  export interface Entry {
    name: string
    group: string
    pkg?: string
    props: Field[]
    events: string[]
    slots: string[]
    methods: string[]
    dataAttributes: string[]
    cssTokens: string[]
    parts: string[]
  }
  const catalog: Entry[]
  export default catalog
}
