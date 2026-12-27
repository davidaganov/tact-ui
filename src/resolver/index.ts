import { NUXT_COMPONENT_NAMES } from "../nuxt/index"

export interface TactUiResolverOptions {
  /** Component prefix replacing `Tact` in templates (e.g. `""` -> `Button`, `"Ui"` -> `UiButton`). Defaults to `"Tact"`. */
  prefix?: string
}

export interface TactUiComponentResolveResult {
  name: string
  from: string
}

export interface TactUiComponentResolver {
  type: "component"
  resolve: (name: string) => TactUiComponentResolveResult | undefined
}

const BASE_TO_CANONICAL = new Map<string, string>(
  NUXT_COMPONENT_NAMES.map((name) => [name.replace(/^Tact/, ""), name])
)

export const TactUiResolver = (options: TactUiResolverOptions = {}): TactUiComponentResolver => {
  const prefix = options.prefix ?? "Tact"

  return {
    type: "component",
    resolve: (name: string) => {
      if (prefix && !name.startsWith(prefix)) return undefined
      const baseName = prefix ? name.slice(prefix.length) : name
      const canonical = BASE_TO_CANONICAL.get(baseName)
      if (!canonical) return undefined
      return {
        name: canonical,
        from: "tact-ui"
      }
    }
  }
}

export default TactUiResolver
