import { existsSync } from "node:fs"
import { describe, expect, it, vi } from "vitest"
import * as kit from "../src"
import * as unprefixedKit from "../src/unprefixed"
import tactUiModule, {
  NUXT_COMPONENT_NAMES,
  NUXT_COMPOSABLE_NAMES,
  type TactUiNuxtOptions
} from "../src/nuxt"
import tactUiToastPlugin from "../src/nuxt/toast.plugin"

const createMockNuxt = (tactUi?: TactUiNuxtOptions | false) => {
  const hooks = new Map<string, ((...args: unknown[]) => void)[]>()
  return {
    options: {
      build: { transpile: [] as (string | RegExp)[] },
      plugins: [] as (string | { src: string })[],
      tactUi
    },
    hook(name: string, fn: (...args: unknown[]) => void) {
      const list = hooks.get(name) ?? []
      list.push(fn)
      hooks.set(name, list)
    },
    callHook(name: string, ...args: unknown[]) {
      for (const fn of hooks.get(name) ?? []) fn(...args)
    }
  }
}

describe("tact-ui/nuxt module", () => {
  it("lists every exported Vue component from src/index.ts", () => {
    const exportedComponents = Object.entries(kit)
      .filter(([, value]) => {
        if (!value || typeof value !== "object") return false
        return "render" in value || "setup" in value || "__name" in value
      })
      .map(([name]) => name)
      .sort()

    expect([...NUXT_COMPONENT_NAMES].sort()).toEqual(exportedComponents)
  })

  it("registers transpile, toast plugin, components, and composables by default", () => {
    const nuxt = createMockNuxt()
    tactUiModule({}, nuxt)

    expect(nuxt.options.build.transpile).toContain("tact-ui")
    expect(nuxt.options.plugins).toContain("tact-ui/nuxt/toast-plugin")

    const components: Array<{ pascalName: string; kebabName: string }> = []
    nuxt.callHook("components:extend", components)
    expect(components.length).toBe(NUXT_COMPONENT_NAMES.length)
    expect(components.find((c) => c.pascalName === "TactButton")?.kebabName).toBe("tact-button")

    const presets: Array<{ from: string; imports: string[] }> = []
    nuxt.callHook("imports:sources", presets)
    expect(presets).toEqual([{ from: "tact-ui", imports: [...NUXT_COMPOSABLE_NAMES] }])
  })

  it("auto-imports only names that the package exports", () => {
    expect(NUXT_COMPOSABLE_NAMES.filter((name) => !(name in kit))).toEqual([])
    expect(NUXT_COMPOSABLE_NAMES).toEqual(
      expect.arrayContaining(["useTheme", "runThemeTransition", "useToast"])
    )
  })

  it("respects prefix and disable flags", () => {
    const nuxt = createMockNuxt()
    tactUiModule({ prefix: "Ui", composables: false, toast: false }, nuxt)

    expect(nuxt.options.plugins).toEqual([])

    const components: Array<{ pascalName: string; kebabName: string }> = []
    nuxt.callHook("components:extend", components)
    expect(components.find((c) => c.pascalName === "UiButton")?.kebabName).toBe("ui-button")

    const unprefixedNuxt = createMockNuxt()
    tactUiModule({ prefix: "", composables: false, toast: false }, unprefixedNuxt)
    const unprefixedComponents: Array<{ pascalName: string; kebabName: string }> = []
    unprefixedNuxt.callHook("components:extend", unprefixedComponents)
    expect(unprefixedComponents.find((c) => c.pascalName === "Button")?.kebabName).toBe("button")

    const presets: unknown[] = []
    nuxt.callHook("imports:sources", presets)
    expect(presets).toEqual([])
  })

  // Not `Transition` in particular: the compiler of Vue would never look for it
  it("uses the names of tact-ui/unprefixed when the prefix is empty", () => {
    const nuxt = createMockNuxt({ prefix: "" })
    tactUiModule(undefined, nuxt)

    const components: Array<{ pascalName: string; filePath: string }> = []
    nuxt.callHook("components:extend", components)
    const exports: Record<string, unknown> = unprefixedKit
    for (const { pascalName, filePath } of components) {
      const [name] = /Tact\w+(?=\.vue\.js$)/.exec(filePath)!
      expect(exports[pascalName], pascalName).toBe((kit as Record<string, unknown>)[name])
    }
    expect(components.map(({ pascalName }) => pascalName)).toContain("MotionTransition")
  })

  // With the common entry of the package, a single `Lazy` component would load the whole library.
  // `pnpm check:pkg` looks at the same files in the built package.
  it("registers every component from its own file", () => {
    const nuxt = createMockNuxt()
    tactUiModule({}, nuxt)

    const components: Array<{ pascalName: string; filePath: string; export: string }> = []
    nuxt.callHook("components:extend", components)
    for (const { pascalName, filePath, export: exportName } of components) {
      expect(filePath).toMatch(new RegExp(`/components/.*/?${pascalName}\\.vue\\.js$`))
      expect(existsSync(filePath.replace(/\.js$/, "")), filePath).toBe(true)
      expect(exportName).toBe("default")
    }
  })

  // Nuxt builds `#components` from the components whose mode is "all" or that of the current build
  it("makes every component available in #components", () => {
    const nuxt = createMockNuxt()
    tactUiModule({}, nuxt)

    const components: Array<{ mode: string }> = []
    nuxt.callHook("components:extend", components)
    expect(new Set(components.map(({ mode }) => mode))).toEqual(new Set(["all"]))
  })

  it("leaves a component of the app with the same name alone", () => {
    const nuxt = createMockNuxt()
    tactUiModule({}, nuxt)

    const own = { pascalName: "TactButton", filePath: "/app/components/TactButton.vue" }
    const components = [own]
    nuxt.callHook("components:extend", components)
    expect(components.filter(({ pascalName }) => pascalName === "TactButton")).toEqual([own])
    expect(components).toHaveLength(NUXT_COMPONENT_NAMES.length)
  })

  it("reads the tactUi key of nuxt.config, inline options win", () => {
    const nuxt = createMockNuxt({ prefix: "Config", toast: false })
    tactUiModule({ prefix: "Inline" }, nuxt)

    expect(nuxt.options.plugins).toEqual([])
    const components: Array<{ pascalName: string }> = []
    nuxt.callHook("components:extend", components)
    expect(components[0]?.pascalName).toBe(`Inline${NUXT_COMPONENT_NAMES[0].replace(/^Tact/, "")}`)
  })

  it("does nothing when tactUi is false", () => {
    const nuxt = createMockNuxt(false)
    tactUiModule(undefined, nuxt)

    expect(nuxt.options.build.transpile).toEqual([])
    expect(nuxt.options.plugins).toEqual([])
    const components: unknown[] = []
    nuxt.callHook("components:extend", components)
    expect(components).toEqual([])
  })

  it("tells Nuxt its name and config key", async () => {
    expect(await tactUiModule.getMeta()).toEqual({ name: "tact-ui", configKey: "tactUi" })
  })

  it("installs createToast on nuxtApp.vueApp", () => {
    const use = vi.fn()
    tactUiToastPlugin.setup({ vueApp: { use } as never })
    expect(use).toHaveBeenCalledOnce()
  })
})
