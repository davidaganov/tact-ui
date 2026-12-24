import type { ComputedRef, Ref } from "vue"

export type DrawerActionLayout = "narrow-end" | "full" | "grid" | "full-fixed"

export interface ManagerCloseConfirmContext {
  closeConfirm: Ref<boolean>
  closeConfirmText: Ref<string | undefined>
}

export interface UseDrawerSwipeCloseOptions {
  isMobile: Ref<boolean>
  fullScreen: ComputedRef<boolean>
  closeConfirm: ComputedRef<boolean>
  onRequestCloseConfirm: () => void
  onCloseConfirmed: () => void
}
