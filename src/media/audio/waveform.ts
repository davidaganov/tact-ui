import { onBeforeUnmount, ref, type Ref, watch } from "vue"
import type { AudioMediaSource } from "./types"

const DEFAULT_MIN_BAR = 0.08

export const formatAudioTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00"
  const total = Math.floor(seconds)
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${String(secs).padStart(2, "0")}`
}

export const normalizePeaks = (peaks: readonly number[], barCount: number): number[] => {
  const count = Math.max(4, Math.floor(barCount))
  if (!peaks.length) {
    return Array.from({ length: count }, () => 0.22)
  }

  const sampled: number[] = []
  const step = peaks.length / count
  let maxVal = 0

  for (let i = 0; i < count; i++) {
    const start = Math.floor(i * step)
    const end = Math.max(start + 1, Math.floor((i + 1) * step))
    let peak = 0
    for (let j = start; j < end && j < peaks.length; j++) {
      const value = Math.abs(Number(peaks[j]) || 0)
      if (value > peak) peak = value
    }
    if (peak > maxVal) maxVal = peak
    sampled.push(peak)
  }

  const scale = maxVal > 0 ? maxVal : 1
  return sampled.map((value) =>
    Number(Math.max(DEFAULT_MIN_BAR, Math.min(1, value / scale)).toFixed(3))
  )
}

export const extractPeaksFromChannelData = (
  channelData: ArrayLike<number>,
  barCount: number
): number[] => {
  const count = Math.max(4, Math.floor(barCount))
  if (!channelData.length) return normalizePeaks([], count)
  const blockSize = Math.max(1, Math.floor(channelData.length / count))
  const raw: number[] = []

  for (let i = 0; i < count; i++) {
    const start = i * blockSize
    const end = Math.min(channelData.length, start + blockSize)
    let max = 0
    for (let j = start; j < end; j++) {
      const amp = Math.abs(channelData[j] ?? 0)
      if (amp > max) max = amp
    }
    raw.push(max)
  }

  return normalizePeaks(raw, count)
}

export const pointerPositionToTime = (
  clientX: number,
  rectLeft: number,
  rectWidth: number,
  duration: number
): number => {
  if (!Number.isFinite(duration) || duration <= 0 || rectWidth <= 0) return 0
  const ratio = Math.max(0, Math.min(1, (clientX - rectLeft) / rectWidth))
  return ratio * duration
}

export interface DecodeAudioOptions {
  barCount: number
  maxDecodeBytes: number
  maxDecodeDuration: number
  signal?: AbortSignal
}

export const decodeAudioPeaks = async (
  source: Exclude<AudioMediaSource, null>,
  options: DecodeAudioOptions
): Promise<{ peaks: number[]; duration: number }> => {
  const { barCount, maxDecodeBytes, maxDecodeDuration, signal } = options
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError")

  let buffer: ArrayBuffer
  if (typeof source === "string") {
    const response = await fetch(source, { signal })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const contentLength = Number(response.headers.get("content-length") ?? 0)
    if (contentLength > 0 && contentLength > maxDecodeBytes) {
      throw new Error("DECODE_LIMIT_BYTES")
    }
    buffer = await response.arrayBuffer()
  } else {
    if (source.size > maxDecodeBytes) throw new Error("DECODE_LIMIT_BYTES")
    buffer = await source.arrayBuffer()
  }

  if (buffer.byteLength > maxDecodeBytes) throw new Error("DECODE_LIMIT_BYTES")
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError")

  const AudioCtx =
    typeof window !== "undefined"
      ? window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      : undefined
  if (!AudioCtx) throw new Error("AUDIO_CONTEXT_UNAVAILABLE")

  const ctx = new AudioCtx()
  try {
    const decoded = await ctx.decodeAudioData(buffer.slice(0))
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError")
    if (decoded.duration > maxDecodeDuration) throw new Error("DECODE_LIMIT_DURATION")
    const channelData = decoded.getChannelData(0)
    return {
      peaks: extractPeaksFromChannelData(channelData, barCount),
      duration: decoded.duration
    }
  } finally {
    if (ctx.state !== "closed") {
      await ctx.close().catch(() => {})
    }
  }
}

export const useAudioObjectUrl = (source: Ref<AudioMediaSource>) => {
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
