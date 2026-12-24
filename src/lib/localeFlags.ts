import denmarkFlag from "../assets/flags/denmark.png"
import finlandFlag from "../assets/flags/finland.png"
import franceFlag from "../assets/flags/france.png"
import germanyFlag from "../assets/flags/germany.png"
import latviaFlag from "../assets/flags/latvia.png"
import norwayFlag from "../assets/flags/norway.png"
import russiaFlag from "../assets/flags/russia.png"
import spainFlag from "../assets/flags/spain.webp"
import swedenFlag from "../assets/flags/sweden.webp"
import turkeyFlag from "../assets/flags/turkey.webp"
import usaFlag from "../assets/flags/usa.png"

const LOCALE_FLAG_MAP: Record<string, string> = {
  da: denmarkFlag,
  de: germanyFlag,
  en: usaFlag,
  es: spainFlag,
  fi: finlandFlag,
  fr: franceFlag,
  lv: latviaFlag,
  nb: norwayFlag,
  nn: norwayFlag,
  no: norwayFlag,
  ru: russiaFlag,
  sv: swedenFlag,
  tr: turkeyFlag
}

export const getLocaleFlagSrc = (code?: string | number | null): string | null => {
  if (code == null) return null
  const normalized = String(code).trim().toLowerCase()
  if (!normalized) return null

  const baseCode = normalized.split(/[-_]/)[0]
  return LOCALE_FLAG_MAP[normalized] ?? (baseCode ? LOCALE_FLAG_MAP[baseCode] : null) ?? null
}
