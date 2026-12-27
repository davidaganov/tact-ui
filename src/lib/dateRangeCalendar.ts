import type { DateValue } from "@internationalized/date"
import { cn } from "./cn"

export interface DateRangeDayCellState {
  selected: boolean
  selectionStart: boolean
  selectionEnd: boolean
  highlighted: boolean
  highlightedStart: boolean
  highlightedEnd: boolean
  today: boolean
  disabled: boolean
  dayIndex: number
}

export const normalizeDateRangeBounds = (start: DateValue, end: DateValue) => {
  const from = start.compare(end) <= 0 ? start : end
  const to = start.compare(end) <= 0 ? end : start
  return { from: from.toString(), to: to.toString() }
}

export const dateRangeConnectorClass = (state: DateRangeDayCellState) => {
  const isSelectedBand = state.selected && !state.disabled
  const isPreviewBand = !isSelectedBand && state.highlighted && !state.disabled
  if (!isSelectedBand && !isPreviewBand) return ""

  const isStart = state.selectionStart || (isPreviewBand && state.highlightedStart)
  const isEnd = state.selectionEnd || (isPreviewBand && state.highlightedEnd)
  if (isStart && isEnd) return ""

  return cn(
    "pointer-events-none absolute inset-y-0.5",
    isSelectedBand ? "bg-primary-100/75" : "bg-primary-50",
    isStart && "left-1/2 right-0",
    isEnd && "left-0 right-1/2",
    !isStart && !isEnd && "inset-x-0",
    !isStart && state.dayIndex === 0 && "rounded-l-(--ui-radius-control)",
    !isEnd && state.dayIndex === 6 && "rounded-r-(--ui-radius-control)"
  )
}

export const dateRangeDayButtonClass = (state: DateRangeDayCellState) => {
  const isEdge = state.selectionStart || state.selectionEnd
  return cn(
    "relative z-10 flex size-full max-w-(--ui-control-h-sm) items-center justify-center rounded-(--ui-radius-control) text-xs font-medium tabular-nums transition-colors",
    state.disabled ? "text-fg-500 cursor-not-allowed line-through" : "cursor-pointer",
    isEdge && "bg-primary text-(--ui-primary-on) font-semibold",
    !isEdge && state.selected && !state.disabled && "text-fg hover:bg-primary-100 font-semibold",
    !isEdge &&
      !state.selected &&
      state.highlightedEnd &&
      !state.disabled &&
      "border-primary text-fg border font-semibold",
    !isEdge &&
      !state.selected &&
      !state.highlightedEnd &&
      !state.disabled &&
      "text-fg hover:ring-fg/25 hover:bg-surface-100 hover:ring-1 hover:ring-inset",
    !isEdge &&
      state.today &&
      !state.disabled &&
      "text-fg decoration-primary font-semibold underline underline-offset-4"
  )
}
