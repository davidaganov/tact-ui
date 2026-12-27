export const navigateButtonGroup = (event: KeyboardEvent) => {
  const root = event.currentTarget
  if (!(root instanceof HTMLElement) || event.defaultPrevented) return
  const buttons = Array.from(
    root.querySelectorAll<HTMLButtonElement>("button[data-group-item]:not([disabled])")
  )
  const index = buttons.findIndex((button) => button === event.target)
  if (index === -1) return
  const direction = getComputedStyle(root).direction === "rtl" ? -1 : 1
  const offsets: Record<string, number> = {
    ArrowLeft: -direction,
    ArrowRight: direction,
    ArrowDown: 1,
    ArrowUp: -1,
    Home: -index,
    End: buttons.length - 1 - index
  }
  const offset = offsets[event.key]
  if (offset === undefined) return
  event.preventDefault()
  buttons[(index + offset + buttons.length) % buttons.length]?.focus()
}
