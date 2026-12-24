import type { MaybeRefOrGetter } from "vue"

export interface DragState {
  isDragging: boolean
  counter: number
}

export interface DragDropOptions {
  allowedTypes: MaybeRefOrGetter<string[]>
  disabled?: MaybeRefOrGetter<boolean>
  filterDroppedFiles?: boolean
  validateDragItems?: (items: DataTransferItemList) => boolean
  onDrop?: (files: File[]) => void
}
