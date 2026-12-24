import type { Component } from "vue"

export type ToastType = "success" | "error" | "warning" | "info"

export type ToastPosition =
  "top" | "bottom" | "left" | "right" | "top-left" | "top-right" | "bottom-left" | "bottom-right"

export type ToastActionVariant = "primary" | "secondary" | "ghost" | "danger"

export interface ToastAction {
  text: string
  variant?: ToastActionVariant | "text" | "flat" | "elevated" | "tonal" | "outlined"
  handler: (toastId: string) => void
}

export interface ToastItem {
  id: string
  type: ToastType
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
}
