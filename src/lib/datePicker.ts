import {
  type CalendarDate,
  DateFormatter,
  type DateValue,
  parseDate
} from "@internationalized/date"

const MONTHS_COUNT = 12
const MS_PER_DAY = 86_400_000

export const parseSafeDate = (value?: string): CalendarDate | undefined => {
  if (!value) return undefined
  try {
    return parseDate(value)
  } catch {
    return undefined
  }
}

export const getShortMonthOptions = (locale: string): Array<{ month: number; label: string }> => {
  const formatter = new Intl.DateTimeFormat(locale, { month: "short" })
  return Array.from({ length: MONTHS_COUNT }, (_, idx) => ({
    month: idx + 1,
    label: formatter.format(new Date(2000, idx, 1))
  }))
}

export const diffCalendarDays = (start: DateValue, end: DateValue): number => {
  const startUtc = Date.UTC(start.year, start.month - 1, start.day)
  const endUtc = Date.UTC(end.year, end.month - 1, end.day)
  return Math.round((endUtc - startUtc) / MS_PER_DAY)
}

export const isMonthInView = (
  target: DateValue,
  viewStart: DateValue,
  monthsCount: number
): boolean => {
  const targetIndex = target.year * MONTHS_COUNT + (target.month - 1)
  const viewIndex = viewStart.year * MONTHS_COUNT + (viewStart.month - 1)
  return targetIndex >= viewIndex && targetIndex < viewIndex + monthsCount
}

export const formatMonthHeading = (month: DateValue, locale: string, timeZone: string): string => {
  const formatted = new DateFormatter(locale, {
    month: "long",
    year: "numeric"
  }).format(month.toDate(timeZone))

  return formatted ? formatted.charAt(0).toUpperCase() + formatted.slice(1) : formatted
}

export const formatCompactDateRange = (
  start: DateValue,
  end: DateValue,
  locale: string,
  timeZone: string
): string => {
  const fullFormatter = new DateFormatter(locale, {
    day: "numeric",
    month: "short",
    year: "numeric"
  })

  if (start.compare(end) === 0) {
    return fullFormatter.format(start.toDate(timeZone))
  }

  if (start.year === end.year) {
    const shortFormatter = new DateFormatter(locale, {
      day: "numeric",
      month: "short"
    })
    return `${shortFormatter.format(start.toDate(timeZone))} – ${fullFormatter.format(end.toDate(timeZone))}`
  }

  return `${fullFormatter.format(start.toDate(timeZone))} – ${fullFormatter.format(end.toDate(timeZone))}`
}

export const resolvePresetRange = (
  days: number,
  anchor: "start" | "end",
  currentStart: CalendarDate | undefined,
  minDate: CalendarDate,
  maxDate: CalendarDate
): { start: CalendarDate; end: CalendarDate } => {
  if (anchor === "start") {
    const base = currentStart ?? minDate
    const start = base.compare(minDate) < 0 ? minDate : base.compare(maxDate) > 0 ? maxDate : base
    const rawEnd = start.add({ days })
    const end = rawEnd.compare(maxDate) > 0 ? maxDate : rawEnd
    return { start, end }
  }

  const end = maxDate
  const rawStart = end.subtract({ days: Math.max(0, days - 1) })
  const start = rawStart.compare(minDate) < 0 ? minDate : rawStart
  return { start, end }
}

export const isPresetRangeActive = (
  days: number,
  anchor: "start" | "end",
  start: DateValue | undefined,
  end: DateValue | undefined,
  maxDate: DateValue
): boolean => {
  if (!start || !end) return false
  const span = diffCalendarDays(start, end)
  if (anchor === "start") {
    return span === days
  }
  return end.compare(maxDate) === 0 && span === Math.max(0, days - 1)
}
