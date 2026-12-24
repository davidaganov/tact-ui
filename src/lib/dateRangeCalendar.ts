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
    !isStart && state.dayIndex === 0 && "rounded-l-full",
    !isEnd && state.dayIndex === 6 && "rounded-r-full"
  )
}

export const dateRangeDayButtonClass = (state: DateRangeDayCellState) => {
  const isEdge = state.selectionStart || state.selectionEnd
  return cn(
    "relative z-10 flex size-8.5 items-center justify-center rounded-full text-[13px] font-medium tabular-nums transition-colors",
    state.disabled ? "text-fg-300 cursor-not-allowed line-through opacity-45" : "cursor-pointer",
    isEdge && "bg-primary shadow-1 font-semibold text-white",
    !isEdge &&
      state.selected &&
      !state.disabled &&
      "text-primary-500 hover:bg-primary-100 font-semibold",
    !isEdge &&
      !state.selected &&
      state.highlightedEnd &&
      !state.disabled &&
      "border-primary text-primary-500 border font-semibold",
    !isEdge &&
      !state.selected &&
      !state.highlightedEnd &&
      !state.disabled &&
      "text-fg hover:ring-fg/25 hover:bg-surface-100 hover:ring-1 hover:ring-inset",
    !isEdge &&
      state.today &&
      !state.disabled &&
      "text-primary-500 decoration-primary/50 font-semibold underline underline-offset-4"
  )
}
