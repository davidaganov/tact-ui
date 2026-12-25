import type { MaybeRefOrGetter, Ref } from "vue"

export type ImagesPanelLayout = "row" | "grid" | "wrap"

export type ImagesPanelMode = "edit" | "view"

export interface MediaManagerFile {
  name?: string
  url?: string | null
  fileName?: string | null
  file?: File | null
  uploaded?: boolean
}

export interface PendingMediaItem {
  pendingId: string
  name: string
  previewUrl: string
  file?: File
  uploading: boolean
  error?: string
  /** The file this upload replaces. It stays in the model until the upload succeeds. */
  original?: MediaManagerFile
}

export type MediaManagerItem<T extends MediaManagerFile = MediaManagerFile> = T | PendingMediaItem

export interface UseMediaUploadOptions<T extends MediaManagerFile> {
  modelValue: Ref<unknown>
  multiple: MaybeRefOrGetter<boolean>
  accept: MaybeRefOrGetter<string>
  dragAcceptTypes: MaybeRefOrGetter<string[]>
  disabled: MaybeRefOrGetter<boolean>
  maxFiles?: MaybeRefOrGetter<number>
  autoUpload?: MaybeRefOrGetter<boolean>
  parseModelValue: (value: unknown, multiple: boolean) => T[]
  validateFile: (file: File) => string | null
  createLocalItem?: (file: File) => T
  upload?: (file: File) => Promise<T>
  uploadErrorFallback?: string
  formatUploadError?: (error: unknown) => string
  onUpdate: (value: T | T[] | null) => void
}
