import {
  type CalendarDate,
  getDayOfWeek,
  getLocalTimeZone,
  GregorianCalendar,
  parseDate,
  today
} from "@internationalized/date"
import type { GanttScale, GanttScaleTick } from "./types"

const GREGORIAN = new GregorianCalendar()

export const SCALE_DAY_WIDTH: Record<GanttScale, number> = {
  day: 36,
  week: 20,
  month: 9,
  quarter: 4.5
}

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
]

export const parseIsoDate = (iso: string): CalendarDate => parseDate(iso)

export const formatIsoDate = (date: CalendarDate): string => date.toString()

/**
 * Converts a YYYY-MM-DD calendar date to an exact integer Julian day number.
 * Completely independent of local DST transitions.
 */
export const dateToDayNumber = (iso: string): number => GREGORIAN.toJulianDay(parseIsoDate(iso))

export const dayNumberToIso = (dayNumber: number): string =>
  GREGORIAN.fromJulianDay(Math.round(dayNumber)).toString()

export const addCalendarDays = (iso: string, deltaDays: number): string =>
  parseIsoDate(iso)
    .add({ days: Math.round(deltaDays) })
    .toString()

/**
 * Returns the half-open duration `[start, endExclusive)` in whole calendar days.
 * A milestone has `start === endExclusive`, yielding 0.
 */
export const diffCalendarDays = (startIso: string, endExclusiveIso: string): number =>
  dateToDayNumber(endExclusiveIso) - dateToDayNumber(startIso)

export const todayIso = (timeZone?: string): string => {
  try {
    return today(timeZone ?? getLocalTimeZone()).toString()
  } catch {
    return today("UTC").toString()
  }
}

export const isWeekendDay = (dayNumber: number): boolean => {
  const d = GREGORIAN.fromJulianDay(dayNumber)
  const dow = getDayOfWeek(d, "en-US")
  return dow === 0 || dow === 6
}

export const buildScaleTicks = (
  startDay: number,
  endDay: number,
  scale: GanttScale
): { top: GanttScaleTick[]; bottom: GanttScaleTick[] } => {
  const top: GanttScaleTick[] = []
  const bottom: GanttScaleTick[] = []
  if (endDay <= startDay) return { top, bottom }

  // Top header groups: months for day/week, years for month/quarter
  let cursor = startDay
  while (cursor < endDay) {
    const d = GREGORIAN.fromJulianDay(cursor)
    if (scale === "day" || scale === "week") {
      const nextMonth = d.set({ day: 1 }).add({ months: 1 })
      const groupEnd = Math.min(endDay, GREGORIAN.toJulianDay(nextMonth))
      top.push({
        key: `m-${d.year}-${d.month}`,
        label: `${MONTH_SHORT[d.month - 1] ?? d.month} ${d.year}`,
        startDay: cursor,
        spanDays: groupEnd - cursor
      })
      cursor = groupEnd
    } else {
      const nextYear = d.set({ month: 1, day: 1 }).add({ years: 1 })
      const groupEnd = Math.min(endDay, GREGORIAN.toJulianDay(nextYear))
      top.push({
        key: `y-${d.year}`,
        label: String(d.year),
        startDay: cursor,
        spanDays: groupEnd - cursor
      })
      cursor = groupEnd
    }
  }

  // Bottom ticks
  cursor = startDay
  if (scale === "day") {
    while (cursor < endDay) {
      const d = GREGORIAN.fromJulianDay(cursor)
      bottom.push({
        key: `d-${cursor}`,
        label: String(d.day),
        startDay: cursor,
        spanDays: 1,
        isWeekend: isWeekendDay(cursor)
      })
      cursor += 1
    }
  } else if (scale === "week") {
    while (cursor < endDay) {
      const d = GREGORIAN.fromJulianDay(cursor)
      const dow = getDayOfWeek(d, "fr-FR") // Monday = 0 .. Sunday = 6
      const daysUntilNextMonday = 7 - dow
      const tickEnd = Math.min(endDay, cursor + daysUntilNextMonday)
      bottom.push({
        key: `w-${cursor}`,
        label: `${d.day} ${MONTH_SHORT[d.month - 1] ?? ""}`,
        startDay: cursor,
        spanDays: tickEnd - cursor
      })
      cursor = tickEnd
    }
  } else if (scale === "month") {
    while (cursor < endDay) {
      const d = GREGORIAN.fromJulianDay(cursor)
      const nextMonth = d.set({ day: 1 }).add({ months: 1 })
      const tickEnd = Math.min(endDay, GREGORIAN.toJulianDay(nextMonth))
      bottom.push({
        key: `mo-${d.year}-${d.month}`,
        label: MONTH_SHORT[d.month - 1] ?? String(d.month),
        startDay: cursor,
        spanDays: tickEnd - cursor
      })
      cursor = tickEnd
    }
  } else {
    while (cursor < endDay) {
      const d = GREGORIAN.fromJulianDay(cursor)
      const q = Math.floor((d.month - 1) / 3)
      const nextQuarterMonth = (q + 1) * 3 + 1
      const nextQuarter =
        nextQuarterMonth <= 12
          ? d.set({ month: nextQuarterMonth, day: 1 })
          : d.set({ year: d.year + 1, month: 1, day: 1 })
      const tickEnd = Math.min(endDay, GREGORIAN.toJulianDay(nextQuarter))
      bottom.push({
        key: `q-${d.year}-${q + 1}`,
        label: `Q${q + 1}`,
        startDay: cursor,
        spanDays: tickEnd - cursor
      })
      cursor = tickEnd
    }
  }

  return { top, bottom }
}
