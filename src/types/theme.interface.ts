export type ThemeMode = "light" | "dark" | "system"

export interface UseThemeOptions {
  defaultMode?: ThemeMode
  defaultAccent?: string
  storageKey?: string | false
  animate?: boolean
  transitionDuration?: number
}
