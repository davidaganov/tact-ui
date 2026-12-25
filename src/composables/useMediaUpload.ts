import {
  computed,
  getCurrentInstance,
  onBeforeUnmount,
  type Ref,
  ref,
  toRaw,
  toValue,
  watch
} from "vue"
import { useFileDialog } from "@vueuse/core"
import { formatMessage } from "../lib/formatMessage"
import type {
  MediaManagerFile,
  MediaManagerItem,
  PendingMediaItem,
  UseMediaUploadOptions
} from "../types"
import { useDragDrop } from "./useDragDrop"
import { useUiKitConfig } from "./useUiKitConfig"

export const isPendingMediaItem = <T extends MediaManagerFile>(
  item: MediaManagerItem<T>
): item is PendingMediaItem => "pendingId" in item

let pendingCount = 0

const isSameFile = (a: MediaManagerFile, b: MediaManagerFile) =>
  toRaw(a) === toRaw(b) ||
  (Boolean(a.url) && a.url === b.url) ||
  (Boolean(a.fileName) && a.fileName === b.fileName) ||
  (Boolean(a.file) && toRaw(a.file) === toRaw(b.file))

export const useMediaUpload = <T extends MediaManagerFile>(options: UseMediaUploadOptions<T>) => {
  let isMounted = true
  const messages = getCurrentInstance() ? useUiKitConfig().messages : undefined
  const items = ref([]) as Ref<MediaManagerItem<T>[]>
  const errorMessage = ref<string | null>(null)
  const editingItem = ref(null) as Ref<MediaManagerItem<T> | null>

  const multiple = computed(() => toValue(options.multiple))
  const accept = computed(() => toValue(options.accept))
  const isDisabled = () => toValue(options.disabled)
  const isAutoUpload = () => toValue(options.autoUpload) ?? true

  const maxCount = computed(() => {
    if (!multiple.value) return 1
    const configuredMax = toValue(options.maxFiles)
    return configuredMax !== undefined && configuredMax > 0
      ? configuredMax
      : Number.POSITIVE_INFINITY
  })

  const canAddMore = computed(() => {
    if (isDisabled()) return false
    return items.value.length < maxCount.value
  })

  const syncFromModel = () => {
    const synced: MediaManagerItem<T>[] = [
      ...options.parseModelValue(options.modelValue.value, multiple.value)
    ]
    items.value.forEach((item, index) => {
      if (!isPendingMediaItem(item)) return

      const { original } = item
      const isOriginal = (entry: MediaManagerItem<T> | undefined) =>
        entry !== undefined &&
        original !== undefined &&
        !isPendingMediaItem(entry) &&
        isSameFile(entry, original)
      // The same picture may be used twice, so its own place comes first
      const originalIndex = isOriginal(synced[index]) ? index : synced.findIndex(isOriginal)
      if (originalIndex !== -1) synced[originalIndex] = item
      // The parent has removed the replaced file, so there is nothing left to keep for it
      else synced.splice(index, 0, original ? { ...item, original: undefined } : item)
    })
    items.value = synced
  }

  const emitValue = () => {
    const saved = items.value.flatMap((item) => {
      if (!isPendingMediaItem(item)) return [item]
      return item.original ? [item.original as T] : []
    })
    options.onUpdate(multiple.value ? saved : (saved[0] ?? null))
  }

  const resolveUploadError = (error: unknown): string => {
    if (options.formatUploadError) return options.formatUploadError(error)
    if (error instanceof Error && error.message.trim()) return error.message
    return options.uploadErrorFallback ?? "Upload failed"
  }

  const describeLimit = () =>
    formatMessage(messages?.value.media.maxFiles ?? "Maximum number of files: {max}", {
      max: maxCount.value
    })

  const buildLocalItem = (file: File): T => {
    if (options.createLocalItem) return options.createLocalItem(file)
    return { name: file.name, fileName: null, file, uploaded: false } as T
  }

  const uploadPending = async (pendingId: string, file: File) => {
    const uploadFn = options.upload
    if (!uploadFn) return

    const findIndex = () =>
      items.value.findIndex((item) => isPendingMediaItem(item) && item.pendingId === pendingId)

    const initialIndex = findIndex()
    if (initialIndex === -1) return

    const initialPending = items.value[initialIndex] as PendingMediaItem
    items.value[initialIndex] = { ...initialPending, uploading: true, error: undefined }

    try {
      const uploaded = await uploadFn(file)
      if (!isMounted) {
        URL.revokeObjectURL(initialPending.previewUrl)
        return
      }
      const currentIndex = findIndex()
      if (currentIndex === -1) {
        URL.revokeObjectURL(initialPending.previewUrl)
        return
      }

      const currentPending = items.value[currentIndex] as PendingMediaItem
      URL.revokeObjectURL(currentPending.previewUrl)
      items.value[currentIndex] = uploaded
      emitValue()
    } catch (error) {
      if (!isMounted) return
      const currentIndex = findIndex()
      if (currentIndex === -1) return

      const currentPending = items.value[currentIndex] as PendingMediaItem
      items.value[currentIndex] = {
        ...currentPending,
        uploading: false,
        error: resolveUploadError(error)
      }
    }
  }

  const createPendingEntry = (file: File): PendingMediaItem => ({
    pendingId: `pending-${++pendingCount}`,
    name: file.name,
    previewUrl: URL.createObjectURL(file),
    file,
    uploading: true
  })

  const addFiles = (files: File[]) => {
    if (isDisabled() || !files.length) return

    // One error for the whole batch: a valid file must not hide the problem with the previous one
    const errors: string[] = []
    const validFiles = files.filter((file) => {
      const error = options.validateFile(file)
      if (error) errors.push(error)
      return !error
    })
    const remainingSlots = Math.max(0, maxCount.value - items.value.length)
    const toProcess = Number.isFinite(remainingSlots)
      ? validFiles.slice(0, remainingSlots)
      : validFiles
    if (toProcess.length < validFiles.length) errors.push(describeLimit())
    errorMessage.value = errors[0] ?? null

    let addedLocal = false
    for (const file of toProcess) {
      if (!isAutoUpload() || !options.upload) {
        items.value.push(buildLocalItem(file))
        addedLocal = true
        continue
      }

      const pending = createPendingEntry(file)
      items.value.push(pending)
      void uploadPending(pending.pendingId, file)
    }

    if (addedLocal) emitValue()
  }

  const replaceFile = (target: MediaManagerItem<T>, file: File) => {
    errorMessage.value = options.validateFile(file)
    if (errorMessage.value) return

    const index = items.value.findIndex((item) => item === target)
    if (index === -1) return

    if (isPendingMediaItem(target)) {
      URL.revokeObjectURL(target.previewUrl)
    }

    if (!isAutoUpload() || !options.upload) {
      items.value[index] = buildLocalItem(file)
      emitValue()
      return
    }

    const pending: PendingMediaItem = {
      ...createPendingEntry(file),
      original: isPendingMediaItem(target) ? target.original : target
    }
    items.value[index] = pending
    void uploadPending(pending.pendingId, file)
  }

  const removeItem = (target: MediaManagerItem<T>) => {
    const index = items.value.findIndex((item) => item === target)
    if (index === -1) return

    const item = items.value[index]
    if (item && isPendingMediaItem(item)) {
      URL.revokeObjectURL(item.previewUrl)
      if (item.original) {
        // Dismisses the replacement only: the original has never left the model
        items.value[index] = item.original as T
        return
      }
    }

    items.value.splice(index, 1)
    emitValue()
  }

  const { open, onChange } = useFileDialog({
    reset: true
  })

  onChange((fileList) => {
    if (!fileList?.length) return
    const files = Array.from(fileList)

    if (editingItem.value) {
      const first = files[0]
      if (first) replaceFile(editingItem.value, first)
      editingItem.value = null
      return
    }

    addFiles(files)
  })

  const { dragState, handleDrag, resetDragState } = useDragDrop({
    allowedTypes: options.dragAcceptTypes,
    disabled: options.disabled,
    onDrop: (files) => {
      if (isDisabled()) return
      addFiles(files)
    }
  })

  const handleAdd = () => {
    if (!canAddMore.value) return
    editingItem.value = null
    open({
      accept: accept.value,
      multiple: multiple.value
    })
  }

  const handleEdit = (item: MediaManagerItem<T>) => {
    if (isDisabled()) return
    editingItem.value = item
    open({
      accept: accept.value,
      multiple: false
    })
  }

  watch(
    () => toValue(options.disabled),
    () => {
      resetDragState()
      if (isDisabled()) editingItem.value = null
    }
  )

  watch(options.modelValue, syncFromModel, { immediate: true, deep: true })

  if (getCurrentInstance()) {
    onBeforeUnmount(() => {
      isMounted = false
      for (const item of items.value) {
        if (isPendingMediaItem(item)) {
          URL.revokeObjectURL(item.previewUrl)
        }
      }
    })
  }

  return {
    items,
    errorMessage,
    multiple,
    canAddMore,
    dragState,
    handleDrag,
    handleAdd,
    handleEdit,
    removeItem
  }
}
