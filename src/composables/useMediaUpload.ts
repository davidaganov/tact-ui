import { computed, getCurrentInstance, onBeforeUnmount, type Ref, ref, toValue, watch } from "vue"
import { useFileDialog } from "@vueuse/core"
import type {
  MediaManagerFile,
  MediaManagerItem,
  PendingMediaItem,
  UseMediaUploadOptions
} from "../types"
import { useDragDrop } from "./useDragDrop"

export const isPendingMediaItem = <T extends MediaManagerFile>(
  item: MediaManagerItem<T>
): item is PendingMediaItem => "pendingId" in item

export const useMediaUpload = <T extends MediaManagerFile>(options: UseMediaUploadOptions<T>) => {
  let isMounted = true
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
      if (isPendingMediaItem(item)) synced.splice(index, 0, item)
    })
    items.value = synced
  }

  const emitValue = () => {
    const uploaded = items.value.filter((item): item is T => !isPendingMediaItem(item))
    options.onUpdate(multiple.value ? uploaded : (uploaded[0] ?? null))
  }

  const validateFile = (file: File): boolean => {
    const error = options.validateFile(file)
    errorMessage.value = error
    return !error
  }

  const resolveUploadError = (error: unknown): string => {
    if (options.formatUploadError) return options.formatUploadError(error)
    if (error instanceof Error && error.message.trim()) return error.message
    return options.uploadErrorFallback ?? "Upload failed"
  }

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
    pendingId: crypto.randomUUID(),
    name: file.name,
    previewUrl: URL.createObjectURL(file),
    file,
    uploading: true
  })

  const addFiles = (files: File[]) => {
    if (isDisabled() || !files.length) return

    const remainingSlots = Math.max(0, maxCount.value - items.value.length)
    const toProcess = Number.isFinite(remainingSlots) ? files.slice(0, remainingSlots) : files

    let addedLocal = false
    for (const file of toProcess) {
      if (!validateFile(file)) continue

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
    if (!validateFile(file)) return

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

    const pending = createPendingEntry(file)
    items.value[index] = pending
    void uploadPending(pending.pendingId, file)
  }

  const removeItem = (target: MediaManagerItem<T>) => {
    const index = items.value.findIndex((item) => item === target)
    if (index === -1) return

    const item = items.value[index]
    if (item && isPendingMediaItem(item)) URL.revokeObjectURL(item.previewUrl)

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
