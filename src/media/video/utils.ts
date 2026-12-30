import { onBeforeUnmount, ref, type Ref, watch } from "vue"
import type { VideoChapter, VideoErrorCode, VideoMediaSource } from "./types"

export const formatVideoTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00"
  const total = Math.floor(seconds)
  const hrs = Math.floor(total / 3600)
  const mins = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const paddedSecs = String(secs).padStart(2, "0")
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, "0")}:${paddedSecs}`
  return `${mins}:${paddedSecs}`
}

export const resolveVideoErrorCode = (mediaError: MediaError | null): VideoErrorCode => {
  if (!mediaError) return "unknown"
  switch (mediaError.code) {
    case 1:
      return "aborted"
    case 2:
      return "network"
    case 3:
      return "decode"
    case 4:
      return "unsupported-codec"
    default:
      return "unknown"
  }
}

export const findActiveChapter = (
  chapters: readonly VideoChapter[],
  currentTime: number
): VideoChapter | null => {
  if (!chapters.length) return null
  let active: VideoChapter | null = null
  for (const chapter of chapters) {
    if (currentTime >= chapter.startTime) {
      if (chapter.endTime === undefined || currentTime < chapter.endTime) active = chapter
    }
  }
  return active
}

export const useVideoObjectUrl = (source: Ref<VideoMediaSource>) => {
  const resolvedUrl = ref<string | null>(null)
  let ownedObjectUrl: string | null = null

  const revokeOwned = () => {
    if (ownedObjectUrl && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
      URL.revokeObjectURL(ownedObjectUrl)
    }
    ownedObjectUrl = null
  }

  watch(
    source,
    (value) => {
      revokeOwned()
      if (!value) {
        resolvedUrl.value = null
        return
      }
      if (typeof value === "string") {
        resolvedUrl.value = value
        return
      }
      if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
        ownedObjectUrl = URL.createObjectURL(value)
        resolvedUrl.value = ownedObjectUrl
      } else {
        resolvedUrl.value = null
      }
    },
    { immediate: true }
  )

  onBeforeUnmount(revokeOwned)

  return { resolvedUrl, revokeOwned }
}
