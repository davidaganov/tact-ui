import type { OptionPickerGroup, OptionPickerItem } from "../types"

export const groupOptionPickerItems = <T extends OptionPickerItem>(
  items: readonly T[],
  search = ""
): OptionPickerGroup<T>[] => {
  const normalizedSearch = search.trim().toLocaleLowerCase()
  const groups = new Map<string, T[]>()

  for (const item of items) {
    const value = String(item.value).toLocaleLowerCase()
    const label = String(item.label ?? item.value).toLocaleLowerCase()
    const badge = String(item.badge ?? "").toLocaleLowerCase()
    const groupName = item.group ?? ""

    const matches =
      !normalizedSearch ||
      value.includes(normalizedSearch) ||
      label.includes(normalizedSearch) ||
      badge.includes(normalizedSearch) ||
      groupName.toLocaleLowerCase().includes(normalizedSearch)

    if (!matches) continue

    const groupItems = groups.get(groupName) ?? []
    groupItems.push(item)
    groups.set(groupName, groupItems)
  }

  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, groupItems]) => ({
      name,
      items: groupItems.sort((left, right) =>
        String(left.label ?? left.value).localeCompare(String(right.label ?? right.value))
      )
    }))
}
