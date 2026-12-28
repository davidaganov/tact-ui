import type { UiDropdownItem } from "../types"

/**
 * The check mark alone says nothing to a screen reader. The keys are added only when needed: an
 * explicit `undefined` would erase the role that Reka UI sets.
 */
export const checkedItemAttrs = ({ selection, checked }: UiDropdownItem) => {
  if (!selection && checked === undefined) return {}
  return { role: `menuitem${selection ?? "checkbox"}`, "aria-checked": Boolean(checked) }
}
