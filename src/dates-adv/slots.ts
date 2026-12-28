/** 9.5 -> 09:30 */
export const formatHour = (hour: number) => {
  const minutes = Math.round(hour * 60)
  return [Math.floor(minutes / 60) % 24, minutes % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":")
}

/** Arrow keys move between the slots of a grid, which is a single tab stop */
export const navigateSlots = (event: KeyboardEvent, columns: number) => {
  const slot = event.currentTarget
  const grid = slot instanceof HTMLElement ? slot.closest("[data-slot-grid]") : null
  if (!(slot instanceof HTMLElement) || !grid) return
  const slots = Array.from(grid.querySelectorAll<HTMLElement>("[data-slot-button]"))
  const index = slots.indexOf(slot)
  const column = index % columns
  const isRtl = getComputedStyle(slot).direction === "rtl"
  const toLeft = column > 0 ? -1 : 0
  const toRight = column < columns - 1 ? 1 : 0
  const offsets: Record<string, number> = {
    ArrowLeft: isRtl ? toRight : toLeft,
    ArrowRight: isRtl ? toLeft : toRight,
    ArrowUp: -columns,
    ArrowDown: columns,
    Home: -column,
    End: columns - 1 - column
  }
  const offset = offsets[event.key]
  if (offset === undefined) return
  event.preventDefault()
  slots[index + offset]?.focus()
}
