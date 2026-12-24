import {
  getCurrentInstance,
  inject,
  type InjectionKey,
  onBeforeUnmount,
  provide,
  ref,
  type Ref,
  watch
} from "vue"
import type { ManagerCloseConfirmContext } from "../types"

export const MANAGER_CLOSE_CONFIRM_KEY: InjectionKey<ManagerCloseConfirmContext> =
  Symbol("managerCloseConfirm")

export interface UseManagerCloseConfirmProviderReturn extends ManagerCloseConfirmContext {
  resetCloseConfirm: () => void
}

export const useManagerCloseConfirmProvider = (): UseManagerCloseConfirmProviderReturn => {
  const closeConfirm = ref(false)
  const closeConfirmText = ref<string>()

  const context: ManagerCloseConfirmContext = {
    closeConfirm,
    closeConfirmText
  }

  provide(MANAGER_CLOSE_CONFIRM_KEY, context)

  const resetCloseConfirm = () => {
    closeConfirm.value = false
    closeConfirmText.value = undefined
  }

  return {
    closeConfirm,
    closeConfirmText,
    resetCloseConfirm
  }
}

export const useManagerCloseConfirm = (): ManagerCloseConfirmContext => {
  const context = inject(MANAGER_CLOSE_CONFIRM_KEY)

  if (!context) {
    throw new Error("useManagerCloseConfirm must be used within a manager provider")
  }

  return context
}

export const useManagerUnsavedChanges = (
  hasChanges: Ref<boolean>,
  text?: Ref<string | undefined>
): void => {
  const { closeConfirm, closeConfirmText } = useManagerCloseConfirm()

  watch(
    hasChanges,
    (value) => {
      closeConfirm.value = value
    },
    { immediate: true }
  )

  if (text) {
    watch(
      text,
      (value) => {
        closeConfirmText.value = value
      },
      { immediate: true }
    )
  }

  if (getCurrentInstance()) {
    onBeforeUnmount(() => {
      closeConfirm.value = false
      closeConfirmText.value = undefined
    })
  }
}
