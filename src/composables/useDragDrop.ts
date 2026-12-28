import { getCurrentInstance, onBeforeUnmount, readonly, ref, toValue } from "vue"
import type { DragDropOptions, DragState } from "../types"

const matchesAllowedType = (mime: string, allowedTypes: string[]) => {
  return allowedTypes.some((type) =>
    type.includes("*") ? mime.startsWith(type.split("*")[0] ?? "") : mime === type
  )
}

export const useDragDrop = (options: DragDropOptions) => {
  const dragState = ref<DragState>({ isDragging: false, counter: 0 })

  const isDisabled = () => Boolean(toValue(options.disabled))
  const getAllowedTypes = () => toValue(options.allowedTypes)

  const isValidDragItem = (items: DataTransferItemList): boolean => {
    if (options.validateDragItems) return options.validateDragItems(items)
    const allowed = getAllowedTypes()
    if (!allowed.length) return true
    return Array.from(items).some((item) => matchesAllowedType(item.type, allowed))
  }

  const filterFiles = (files: File[]): File[] => {
    const allowed = getAllowedTypes()
    if (options.filterDroppedFiles === false || !allowed.length) return files
    return files.filter((file) => matchesAllowedType(file.type, allowed))
  }

  const handleDrag = {
    enter: (event: DragEvent) => {
      if (isDisabled()) return

      const items = event.dataTransfer?.items
      if (!items?.length) return

      if (isValidDragItem(items)) {
        event.preventDefault()
        dragState.value.counter++
        dragState.value.isDragging = true
      }
    },

    leave: (event: DragEvent) => {
      if (isDisabled()) return

      event.preventDefault()
      const next = Math.max(0, dragState.value.counter - 1)
      dragState.value.counter = next
      if (next === 0) {
        dragState.value.isDragging = false
      }
    },

    drop: (event: DragEvent) => {
      // The browser would open the file in place of the page, also when the zone is disabled
      event.preventDefault()
      if (isDisabled()) return

      dragState.value = { isDragging: false, counter: 0 }

      const files = filterFiles(Array.from(event.dataTransfer?.files ?? []))
      if (files.length) options.onDrop?.(files)
    },

    over: (event: DragEvent) => {
      event.preventDefault()
      if (isDisabled() && event.dataTransfer) event.dataTransfer.dropEffect = "none"
    }
  }

  const resetDragState = () => {
    dragState.value = { isDragging: false, counter: 0 }
  }

  if (getCurrentInstance()) {
    onBeforeUnmount(resetDragState)
  }

  return {
    dragState: readonly(dragState),
    handleDrag,
    resetDragState
  }
}
