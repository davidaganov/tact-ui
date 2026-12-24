import { parseTime, Time } from "@internationalized/date"

export const padTimeUnit = (value: number) => String(value).padStart(2, "0")

export const formatTime = (hour: number, minute: number) =>
  `${padTimeUnit(hour)}:${padTimeUnit(minute)}`

export const parseSafeTime = (value?: string): Time | undefined => {
  if (!value || !/^\d{1,2}:\d{2}(:\d{2})?$/.test(value)) return undefined
  try {
    return parseTime(value)
  } catch {
    return undefined
  }
}

export const isTimeOptionDisabled = (
  hour: number,
  minute: number,
  minTime?: Time,
  maxTime?: Time
) => {
  const candidate = new Time(hour, minute)
  if (minTime && candidate.compare(minTime) < 0) return true
  if (maxTime && candidate.compare(maxTime) > 0) return true
  return false
}

export const findAvailableHour = (minute: number, minTime?: Time, maxTime?: Time) =>
  Array.from({ length: 24 }, (_, hour) => hour).find(
    (hour) => !isTimeOptionDisabled(hour, minute, minTime, maxTime)
  )

export const findAvailableMinute = (
  hour: number,
  minutes: number[],
  preferred: number | null,
  minTime?: Time,
  maxTime?: Time
) => {
  if (preferred !== null && !isTimeOptionDisabled(hour, preferred, minTime, maxTime)) {
    return preferred
  }
  return minutes.find((minute) => !isTimeOptionDisabled(hour, minute, minTime, maxTime))
}
