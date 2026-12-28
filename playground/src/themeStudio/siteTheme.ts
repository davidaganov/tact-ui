import { isUiThemeOptions, resolveUiTheme } from "../../../src"
import type { UiTheme } from "../../../src/types/theme.interface"
import { safeCssDeclaration } from "./export"

/** The surfaces of a ready-made theme are tokens, without them only its colors would be left */
export type SiteTheme = UiTheme & { tokens?: Record<string, string> }

export const resolveSiteTheme = ({ tokens, ...theme }: SiteTheme): SiteTheme => ({
  ...resolveUiTheme(theme),
  ...(tokens && { tokens: Object.fromEntries(Object.entries(tokens).filter(safeCssDeclaration)) })
})

/** Reads a theme from the storage of the browser */
export const parseSiteTheme = (saved: unknown): SiteTheme | undefined => {
  if (!saved || typeof saved !== "object") return undefined
  const { tokens, ...theme } = saved as SiteTheme
  if (!isUiThemeOptions(theme)) return undefined
  const isRecord = tokens && Object.values(tokens).every((value) => typeof value === "string")
  return resolveSiteTheme({ ...theme, tokens: isRecord ? tokens : undefined })
}
