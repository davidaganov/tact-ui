import type { UiComponentDefaults, UiTheme } from "../../../../src"

export const STUDIO_PREVIEW_QUERY = "theme-studio-preview"
export const STUDIO_PREVIEW_READY = "tact:studio:ready"
export const STUDIO_PREVIEW_UPDATE = "tact:studio:update"
export const STUDIO_PREVIEW_PICK = "tact:studio:pick"
export const STUDIO_PREVIEW_ESCAPE = "tact:studio:escape"

export const studioScenes = ["cards", "application", "marketing", "mail"] as const
export type StudioScene = (typeof studioScenes)[number]
export type StudioComponent = string

export interface StudioPickedComponent {
  component: StudioComponent
  width: number
  height: number
  radius: string
  fontSize: string
  background: string
  color: string
  borderColor: string
}

export interface StudioPreviewProps {
  theme: UiTheme
  scheme: "light" | "dark"
  scene: StudioScene
  components?: UiComponentDefaults
  tokens?: Record<string, string>
  inspect?: boolean
  lang?: "en" | "ru"
  label?: string
}

export function isStudioComponent(value: unknown): value is StudioComponent {
  return typeof value === "string" && /^[A-Z][A-Za-z0-9]+$/.test(value)
}
