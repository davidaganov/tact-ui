import type { Component } from "vue"
import type { UiColor } from "./appearance.type"
import type { ButtonVariant } from "./button.type"

export type ToastType = "success" | "error" | "warning" | "info"

export type ToastVariant = "solid" | "surface" | "soft"

export type ToastPosition =
  "top" | "bottom" | "left" | "right" | "top-left" | "top-right" | "bottom-left" | "bottom-right"

export interface ToastAction {
  text: string
  variant?: ButtonVariant
  color?: UiColor
  handler: (toastId: string) => void
}

export interface ToastItem {
  id: string
  type: ToastType
  variant?: ToastVariant
  message: string
  title?: string
  position?: ToastPosition
  timeout?: number
  actions?: ToastAction[]
  icon?: Component
  timestamp?: number
  showProgress?: boolean
  progress?: number
  closable?: boolean
  loading?: boolean
  onClose?: (id: string) => void
}

export type ToastInput = Omit<ToastItem, "id">

export type ToastOptions = Omit<Partial<ToastItem>, "type" | "message" | "id">

export type ToastUpdate = Partial<Omit<ToastItem, "id" | "timestamp">>

export interface ToastDefaults {
  timeout?: number
  position?: ToastPosition
  maxStack?: number
  variant?: ToastVariant
}
