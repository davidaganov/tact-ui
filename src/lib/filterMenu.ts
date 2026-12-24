import type { FilterValues } from "../types"

export const splitFilterCommaValues = (value?: string): string[] =>
  value ? value.split(",").filter(Boolean) : []

export const toFilterDraftMap = (values: FilterValues): Record<string, string> => {
  const map: Record<string, string> = {}
  for (const [key, val] of Object.entries(values)) {
    if (typeof val === "string") {
      map[key] = val
    }
  }
  return map
}
