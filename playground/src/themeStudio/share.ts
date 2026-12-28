import type { ThemeStudioDraft } from "./draft"
import { parseStudioImport } from "./export"

const toBase64Url = (bytes: Uint8Array) => {
  let binary = ""
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")
}

const fromBase64Url = (input: string) => {
  const padded = input.replaceAll("-", "+").replaceAll("_", "/")
  const padLen = (4 - (padded.length % 4)) % 4
  const binary = atob(padded + "=".repeat(padLen))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

export const encodeStudioDraft = (draft: ThemeStudioDraft): string => {
  const payload = JSON.stringify({
    version: draft.version,
    basePreset: draft.basePreset,
    overrides: draft.overrides
  })
  return toBase64Url(new TextEncoder().encode(payload))
}

export const decodeStudioDraft = (encoded: string): unknown => {
  if (!encoded || encoded.length > 32_768) throw new Error("Invalid share payload")
  const json = fromBase64Url(encoded)
  return parseStudioImport(json)
}

export const buildShareUrl = (draft: ThemeStudioDraft): string => {
  const encoded = encodeStudioDraft(draft)
  return `${window.location.origin}${window.location.pathname}#/themes?t=${encoded}`
}

/** A reload would bring the shared theme back and replace what was changed since */
export const clearShareParam = () => {
  const { pathname, search, hash } = window.location
  window.history.replaceState(window.history.state, "", pathname + search + hash.split("?")[0])
}

export const readShareParam = (hash = window.location.hash): string | null => {
  const queryIndex = hash.indexOf("?")
  if (queryIndex === -1) return null
  return new URLSearchParams(hash.slice(queryIndex + 1)).get("t")
}
