import type { UiKitMessages } from "../types"

const DATE_PARTS = {
  dateFieldDay: "day",
  dateFieldMonth: "month",
  dateFieldYear: "year",
  dateFieldHour: "hour",
  dateFieldMinute: "minute",
  dateFieldSecond: "second",
  dateFieldDayPeriod: "dayPeriod"
}

/** The `translations` of Reka UI. The names of the date parts are known to the browser. */
export const screenReaderTexts = (locale: string, messages: UiKitMessages) => {
  const texts: Record<string, string | undefined> = { ...messages.screenReader }
  try {
    const names = new Intl.DisplayNames(locale, { type: "dateTimeField" })
    for (const [key, part] of Object.entries(DATE_PARTS)) texts[key] ??= names.of(part)
  } catch {
    // Old browsers do not have these names, Reka UI adds its own English ones
  }
  return texts
}
