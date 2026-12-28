import { NUXT_COMPONENT_NAMES, RENAMED_COMPONENTS } from "../nuxt/index"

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

export const TactUiResolver = (options: TactUiResolverOptions = {}): TactUiComponentResolver => {
  const prefix = options.prefix ?? "Tact"
  const components = new Map(
    NUXT_COMPONENT_NAMES.map((name) => {
      const prefixedName = name.replace(/^Tact/, prefix)
      return [RENAMED_COMPONENTS[prefixedName] ?? prefixedName, name]
    })
  )

  return {
    type: "component",
    resolve: (name: string) => {
      const canonical = components.get(name)
      return canonical ? { name: canonical, from: "tact-ui" } : undefined
    }
  }
}

export default TactUiResolver
