import type { UiKitLocale } from "../types"
import daMessages from "./da.json"
import deMessages from "./de.json"
import enMessages from "./en.json"
import esMessages from "./es.json"
import fiMessages from "./fi.json"
import frMessages from "./fr.json"
import lvMessages from "./lv.json"
import noMessages from "./no.json"
import ruMessages from "./ru.json"
import svMessages from "./sv.json"
import trMessages from "./tr.json"

const defineLocale = (
  code: UiKitLocale["code"],
  messages: UiKitLocale["messages"],
  dir: UiKitLocale["dir"] = "ltr"
): UiKitLocale => ({ code, dir, messages })

export const da = defineLocale("da", daMessages)
export const de = defineLocale("de", deMessages)
export const en = defineLocale("en", enMessages)
export const es = defineLocale("es", esMessages)
export const fi = defineLocale("fi", fiMessages)
export const fr = defineLocale("fr", frMessages)
export const lv = defineLocale("lv", lvMessages)
export const no = defineLocale("no", noMessages)
export const ru = defineLocale("ru", ruMessages)
export const sv = defineLocale("sv", svMessages)
export const tr = defineLocale("tr", trMessages)

export const uiKitLocales = {
  da,
  de,
  en,
  es,
  fi,
  fr,
  lv,
  no,
  ru,
  sv,
  tr
} satisfies Record<string, UiKitLocale>

export type UiKitLocaleCode = keyof typeof uiKitLocales

const localeAliases = new Map<string, UiKitLocaleCode>([
  ["nb", "no"],
  ["nn", "no"]
])

export const isUiKitLocaleCode = (code: string): code is UiKitLocaleCode =>
  Object.hasOwn(uiKitLocales, code)

const findLocale = (code: string): UiKitLocale | undefined => {
  const resolved = localeAliases.get(code) ?? code
  return isUiKitLocaleCode(resolved) ? uiKitLocales[resolved] : undefined
}

export const resolveUiKitLocale = (code?: string | null): UiKitLocale => {
  if (!code) return en

  const normalized = code.trim().toLowerCase().replaceAll("_", "-")
  const [baseCode = normalized] = normalized.split("-")

  return findLocale(normalized) ?? findLocale(baseCode) ?? en
}
