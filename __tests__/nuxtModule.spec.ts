import { describe, expect, it, vi } from "vitest"
import * as kit from "../src"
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

    const components: Array<{ pascalName: string; kebabName: string; export: string }> = []
    nuxt.callHook("components:extend", components)
    expect(components.length).toBe(NUXT_COMPONENT_NAMES.length)
    expect(components.find((c) => c.export === "TactButton")).toMatchObject({
      pascalName: "TactButton",
      kebabName: "tact-button"
    })

    const presets: Array<{ from: string; imports: string[] }> = []
    nuxt.callHook("imports:sources", presets)
    expect(presets).toEqual([{ from: "tact-ui", imports: [...NUXT_COMPOSABLE_NAMES] }])
  })

  it("respects prefix and disable flags", () => {
    const nuxt = createMockNuxt()
    tactUiModule({ prefix: "Ui", composables: false, toast: false }, nuxt)

    expect(nuxt.options.plugins).toEqual([])

    const components: Array<{ pascalName: string; kebabName: string; export: string }> = []
    nuxt.callHook("components:extend", components)
    expect(components.find((c) => c.export === "TactButton")).toMatchObject({
      pascalName: "UiButton",
      kebabName: "ui-button"
    })

    const unprefixedNuxt = createMockNuxt()
    tactUiModule({ prefix: "", composables: false, toast: false }, unprefixedNuxt)
    const unprefixedComponents: Array<{ pascalName: string; kebabName: string; export: string }> =
      []
    unprefixedNuxt.callHook("components:extend", unprefixedComponents)
    expect(unprefixedComponents.find((c) => c.export === "TactButton")).toMatchObject({
      pascalName: "Button",
      kebabName: "button"
    })

    const presets: unknown[] = []
    nuxt.callHook("imports:sources", presets)
    expect(presets).toEqual([])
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

    const own = { pascalName: "UiButton", filePath: "/app/components/UiButton.vue" }
    const components = [own]
    nuxt.callHook("components:extend", components)
    expect(components.filter(({ pascalName }) => pascalName === "UiButton")).toEqual([own])
    expect(components).toHaveLength(NUXT_COMPONENT_NAMES.length)
  })

  it("reads the tactUi key of nuxt.config, inline options win", () => {
    const nuxt = createMockNuxt({ prefix: "Config", toast: false })
    tactUiModule({ prefix: "Inline" }, nuxt)

    expect(nuxt.options.plugins).toEqual([])
    const components: Array<{ pascalName: string }> = []
    nuxt.callHook("components:extend", components)
    expect(components[0]?.pascalName).toBe(`Inline${NUXT_COMPONENT_NAMES[0]}`)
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
