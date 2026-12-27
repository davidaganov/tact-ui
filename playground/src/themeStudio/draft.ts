import { computed, shallowRef, watch } from "vue"
import { isUiThemeOptions, resolveUiTheme, uiPresets } from "../../../src/lib/theme"
import type { UiComponentDefaults } from "../../../src/types/appearance.type"
import type { UiPreset, UiTheme, UiThemeOptions } from "../../../src/types/theme.interface"

export type ThemeStudioOverrides = Omit<UiThemeOptions, "preset"> & {
  components?: UiComponentDefaults
  tokens?: Record<string, string>
}

export interface ThemeStudioDraft {
  version: 2
  basePreset: UiPreset
  overrides: ThemeStudioOverrides
}

type KeyOf<T> = Extract<keyof T, string>
type ValueOf<T, P extends readonly string[]> = P extends readonly [
  infer K extends KeyOf<NonNullable<T>>,
  ...infer Rest extends readonly string[]
]
  ? ValueOf<NonNullable<T>[K], Rest>
  : NonNullable<T>

type Paths<T, Depth extends readonly unknown[] = []> = Depth["length"] extends 4
  ? never
  : {
      [K in KeyOf<T>]: NonNullable<T[K]> extends object
        ? readonly [K] | readonly [K, ...Paths<NonNullable<T[K]>, [...Depth, 1]>]
        : readonly [K]
    }[KeyOf<T>]

export type ThemeStudioPath = Paths<ThemeStudioOverrides>
type RecordValue = Record<string, unknown>
type DraftStorage = Pick<Storage, "getItem" | "setItem">

export type ThemeStudioStorageStatus = "disabled" | "idle" | "saved" | "unavailable" | "invalid"

export const THEME_STUDIO_DRAFT_KEY = "tact-ui:studio-draft:v2"
const LIMIT = 80
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"])
const defaults = resolveUiTheme()
const sections = new Set([
  "typography",
  "motion",
  "surface",
  "background",
  "icons",
  "shape",
  "colors",
  "darkColors"
])
const record = (value: unknown): value is RecordValue =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
const safeKey = (key: string) => key.length <= 100 && !FORBIDDEN_KEYS.has(key)
const preset = (value: unknown): value is UiPreset =>
  typeof value === "string" && Object.hasOwn(uiPresets, value)

function clean(value: unknown, depth = 0): unknown {
  if (depth > 8) throw new Error("Theme document is nested too deeply")
  if (value === undefined || ["string", "boolean"].includes(typeof value)) return value
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (!record(value)) throw new Error("Theme must be plain JSON data")
  const result: RecordValue = {}
  for (const [key, child] of Object.entries(value)) {
    if (!safeKey(key)) throw new Error("Invalid theme key")
    if (child !== undefined) result[key] = clean(child, depth + 1)
  }
  return result
}

function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!record(a) || !record(b)) return false
  const ak = Object.keys(a)
  return (
    ak.length === Object.keys(b).length &&
    ak.every((key) => Object.hasOwn(b, key) && equal(a[key], b[key]))
  )
}

const safeCss = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length <= 512 &&
  !/[;{}<>\\]/.test(value) &&
  !/url\s*\(|@import|expression\s*\(/i.test(value)

function validOverlays(options: RecordValue) {
  if (
    options.tokens !== undefined &&
    (!record(options.tokens) ||
      !Object.entries(options.tokens).every(
        ([key, value]) => /^--ui-[a-z\d-]{1,60}$/.test(key) && safeCss(value)
      ))
  )
    return false
  if (
    options.components !== undefined &&
    (!record(options.components) ||
      !Object.entries(options.components).every(
        ([name, value]) =>
          /^[A-Z][A-Za-z0-9]{0,50}$/.test(name) &&
          record(value) &&
          Object.entries(value).every(([key, setting]) =>
            key === "ui"
              ? record(setting) && Object.values(setting).every(safeCss)
              : safeCss(setting) || typeof setting === "number" || typeof setting === "boolean"
          )
      ))
  )
    return false
  return true
}

function validOverrides(value: unknown): value is ThemeStudioOverrides {
  if (!record(value) || !validOverlays(value)) return false
  return (
    Object.entries(value).every(([key, child]) => {
      if (key === "components" || key === "tokens") return true
      if (key === "preset" || !Object.hasOwn(defaults, key)) return false
      if (!sections.has(key) || ["colors", "darkColors", "shape"].includes(key)) return true
      const keys = defaults[key as keyof UiTheme]
      return (
        record(child) &&
        record(keys) &&
        Object.keys(child).every(
          (nested) =>
            Object.hasOwn(keys, nested) ||
            (key === "typography" && ["display", "body"].includes(nested))
        )
      )
    }) && isUiThemeOptions(value)
  )
}

/** TactUI treats a light primary role as an alias for accent, not as a second override. */
function normalizePrimary(value: ThemeStudioOverrides): ThemeStudioOverrides {
  if (!value.colors || !Object.hasOwn(value.colors, "primary")) return value
  const { colors, ...rest } = value
  const { primary, ...roles } = colors
  return { ...rest, accent: primary, ...(Object.keys(roles).length ? { colors: roles } : {}) }
}

function withoutDefaults(value: RecordValue, base: RecordValue): RecordValue {
  const overrides: RecordValue = {}
  for (const [key, item] of Object.entries(value)) {
    if (!Object.hasOwn(base, key) || !equal(item, base[key])) {
      const next = record(item) && record(base[key]) ? withoutDefaults(item, base[key]) : item
      if (!record(next) || Object.keys(next).length) overrides[key] = next
    }
  }
  return overrides
}

function setPath(object: RecordValue, path: readonly string[], value: unknown): RecordValue {
  const [key, ...rest] = path
  const next = { ...object }
  if (rest.length) {
    const existing = object[key]
    const branch = setPath(record(existing) ? existing : {}, rest, value)
    if (Object.keys(branch).length) next[key] = branch
    else delete next[key]
  } else if (value === undefined) {
    delete next[key]
  } else {
    next[key] = value
  }
  return next
}

function getPath(object: unknown, path: readonly string[]): unknown {
  return path.reduce<unknown>(
    (value, key) => (record(value) && Object.hasOwn(value, key) ? value[key] : undefined),
    object
  )
}

function reconcile(old: RecordValue, next: RecordValue, explicit: RecordValue): RecordValue {
  let result = explicit
  for (const key of new Set([...Object.keys(old), ...Object.keys(next)])) {
    if (equal(old[key], next[key])) continue
    const before = old[key]
    const after = next[key]
    const existing = result[key]
    if (record(before) && record(after)) {
      const branch = reconcile(before, after, record(existing) ? existing : {})
      result = setPath(result, [key], Object.keys(branch).length ? branch : undefined)
    } else {
      result = setPath(result, [key], after)
    }
  }
  return result
}

export function themeStudioDraftToConfig(draft: ThemeStudioDraft) {
  return { ...draft.overrides, preset: draft.basePreset }
}

export function resolveThemeStudioDraft(draft: ThemeStudioDraft): UiTheme {
  return resolveUiTheme(themeStudioDraftToConfig(draft))
}

export function parseThemeStudioDraft(input: unknown): ThemeStudioDraft | null {
  try {
    const value = clean(input)
    if (!record(value)) return null
    if (Object.hasOwn(value, "version")) {
      if (value.version !== 2 || !preset(value.basePreset) || !validOverrides(value.overrides))
        return null
      return {
        version: 2,
        basePreset: value.basePreset,
        overrides: normalizePrimary(value.overrides)
      }
    }

    const { preset: basePreset = "minimal", ...overrides } = value
    if (!preset(basePreset) || !validOverrides(overrides)) return null
    // Resolved themes in v1 storage wrote every axis. Remove inherited defaults
    // so these snapshots can rebase while still resolving to the same theme.
    const fullSnapshot = Object.keys(defaults).every((key) => Object.hasOwn(value, key))
    const canonical = normalizePrimary(overrides)
    const filtered = fullSnapshot
      ? withoutDefaults(
          canonical as RecordValue,
          resolveUiTheme({ preset: basePreset }) as unknown as RecordValue
        )
      : canonical
    return { version: 2, basePreset, overrides: filtered as ThemeStudioOverrides }
  } catch {
    return null
  }
}

export function parseLegacyThemeCollection(
  input: unknown
): Array<{ name: string; draft: ThemeStudioDraft }> {
  if (!Array.isArray(input)) return []
  return input.flatMap((entry) => {
    if (!record(entry) || typeof entry.name !== "string" || !entry.name.trim()) return []
    const draft = parseThemeStudioDraft(entry.draft ?? entry.theme)
    return draft ? [{ name: entry.name, draft }] : []
  })
}

export function useThemeStudioDraft(
  initial: UiTheme,
  options: { storage?: DraftStorage | false; storageKey?: string } = {}
) {
  const storageKey = options.storageKey ?? THEME_STUDIO_DRAFT_KEY
  const getStorage = () =>
    options.storage === false
      ? undefined
      : (options.storage ?? (typeof window === "undefined" ? undefined : window.localStorage))
  const original = parseThemeStudioDraft(initial) ?? {
    version: 2 as const,
    basePreset: initial.preset,
    overrides: {}
  }
  const draft = shallowRef<ThemeStudioDraft>(original)
  const storageStatus = shallowRef<ThemeStudioStorageStatus>(
    options.storage === false ? "disabled" : "idle"
  )
  const past = shallowRef<ThemeStudioDraft[]>([])
  const future = shallowRef<ThemeStudioDraft[]>([])
  let gestureStart: ThemeStudioDraft | undefined
  const theme = computed(() => resolveThemeStudioDraft(draft.value))
  const components = computed(() => draft.value.overrides.components)
  const tokens = computed(() => draft.value.overrides.tokens)
  const canUndo = computed(
    () => past.value.length > 0 || Boolean(gestureStart && !equal(gestureStart, draft.value))
  )
  const canRedo = computed(
    () => future.value.length > 0 && (!gestureStart || equal(gestureStart, draft.value))
  )

  function save() {
    try {
      const storage = getStorage()
      if (!storage) return false
      storage.setItem(storageKey, JSON.stringify(draft.value))
      storageStatus.value = "saved"
      return true
    } catch {
      // Work in-memory if storage is blocked or full.
      storageStatus.value = "unavailable"
      return false
    }
  }

  function load() {
    try {
      const value = getStorage()?.getItem(storageKey)
      if (!value) return false
      let next: ThemeStudioDraft | null
      try {
        next = parseThemeStudioDraft(JSON.parse(value))
      } catch {
        next = null
      }
      if (next) {
        gestureStart = undefined
        draft.value = next
        past.value = []
        future.value = []
        storageStatus.value = "saved"
        return true
      }
      storageStatus.value = "invalid"
    } catch {
      // Keep the current draft if persisted data is unavailable.
      storageStatus.value = "unavailable"
    }
    return false
  }

  function pushHistory(previous: ThemeStudioDraft) {
    past.value = [...past.value, previous].slice(-LIMIT)
    future.value = []
  }

  function beginGesture() {
    if (!gestureStart) gestureStart = draft.value
  }

  function endGesture() {
    const previous = gestureStart
    gestureStart = undefined
    if (previous && !equal(previous, draft.value)) pushHistory(previous)
  }

  function update(next: ThemeStudioDraft) {
    if (equal(draft.value, next)) return
    if (!gestureStart) pushHistory(draft.value)
    draft.value = next
  }

  function set<const P extends ThemeStudioPath>(
    path: P,
    value: ValueOf<ThemeStudioOverrides, P>
  ): boolean
  function set(path: readonly string[], value: unknown): boolean
  function set(path: readonly string[], value: unknown) {
    if (!path.length || path.length > 4 || !path.every(safeKey)) return false
    try {
      const address =
        path.length === 2 && path[0] === "colors" && path[1] === "primary" ? ["accent"] : path
      const overrides = setPath(draft.value.overrides as RecordValue, address, clean(value))
      if (!validOverrides(overrides)) return false
      update({ ...draft.value, overrides: normalizePrimary(overrides) })
      return true
    } catch {
      return false
    }
  }

  function replace(input: unknown) {
    const next = parseThemeStudioDraft(input)
    if (!next) return false
    endGesture()
    update(next)
    return true
  }

  function replaceTheme(value: UiTheme) {
    if (value.preset !== draft.value.basePreset) return replace(value)
    const { preset: _before, ...old } = theme.value
    const { preset: _after, ...next } = value
    const overrides = reconcile(old, next, draft.value.overrides as RecordValue)
    if (!validOverrides(overrides)) return false
    update({ ...draft.value, overrides })
    return true
  }

  function rebase(basePreset: UiPreset, keepOverrides = true) {
    endGesture()
    if (preset(basePreset))
      update({
        version: 2,
        basePreset,
        overrides: keepOverrides ? draft.value.overrides : {}
      })
  }

  function undo() {
    endGesture()
    const previous = past.value.at(-1)
    if (!previous) return
    future.value = [...future.value, draft.value]
    past.value = past.value.slice(0, -1)
    draft.value = previous
  }

  function redo() {
    endGesture()
    const next = future.value.at(-1)
    if (!next) return
    past.value = [...past.value, draft.value].slice(-LIMIT)
    future.value = future.value.slice(0, -1)
    draft.value = next
  }

  load()
  watch(draft, save, { flush: "sync" })
  return {
    draft,
    theme,
    components,
    tokens,
    canUndo,
    canRedo,
    storageStatus,
    load,
    save,
    set,
    replace,
    replaceTheme,
    rebase,
    undo,
    redo,
    beginGesture,
    endGesture,
    reset: (path: readonly string[]) => set(path, undefined),
    resetAll: () => rebase(draft.value.basePreset, false),
    hasOverride: (path: readonly string[]) =>
      getPath(
        draft.value.overrides,
        path.length === 2 && path[0] === "colors" && path[1] === "primary" ? ["accent"] : path
      ) !== undefined
  }
}
