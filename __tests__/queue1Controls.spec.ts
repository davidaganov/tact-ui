import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { defineComponent, h } from "vue"
import { TactProvider, TactVisuallyHidden, useUiKitConfig } from "../src"
import { NUXT_COMPONENT_NAMES } from "../src/nuxt/index"
import TactUiResolver from "../src/resolver/index"

describe("Queue 1 utilities, provider options, and resolver", () => {
  it("renders TactVisuallyHidden content accessible to screen readers", () => {
    const wrapper = mount(TactVisuallyHidden, {
      slots: { default: "Skip to content" }
    })
    expect(wrapper.text()).toBe("Skip to content")
    expect(wrapper.attributes("style")).toContain("position: absolute")
  })

  it("propagates explicit dir (RTL) and CSP nonce through TactProvider", () => {
    let capturedDir = ""
    let capturedNonce: string | undefined

    const Probe = defineComponent({
      setup() {
        const config = useUiKitConfig()
        capturedDir = config.dir.value
        capturedNonce = config.nonce.value
        return () => h("span", `${config.dir.value}:${config.nonce.value ?? ""}`)
      }
    })

    const wrapper = mount(TactProvider, {
      props: { dir: "rtl", nonce: "csp-nonce-123" },
      slots: { default: () => h(Probe) }
    })

    expect(capturedDir).toBe("rtl")
    expect(capturedNonce).toBe("csp-nonce-123")
    expect(wrapper.get('[dir="rtl"]').text()).toBe("rtl:csp-nonce-123")
  })

  it("resolves all public components with default, empty, and custom prefixes", () => {
    const defaultResolver = TactUiResolver()
    expect(defaultResolver.resolve("TactButton")).toEqual({
      name: "TactButton",
      from: "tact-ui"
    })
    expect(defaultResolver.resolve("TactVisuallyHidden")).toEqual({
      name: "TactVisuallyHidden",
      from: "tact-ui"
    })
    expect(defaultResolver.resolve("Button")).toBeUndefined()
    expect(defaultResolver.resolve("TactUnknown")).toBeUndefined()

    const unprefixed = TactUiResolver({ prefix: "" })
    expect(unprefixed.resolve("Button")).toEqual({
      name: "TactButton",
      from: "tact-ui"
    })
    expect(unprefixed.resolve("Menubar")).toEqual({
      name: "TactMenubar",
      from: "tact-ui"
    })

    // Vue takes `<Transition>` for its own component
    expect(unprefixed.resolve("MotionTransition")?.name).toBe("TactTransition")
    expect(unprefixed.resolve("Transition")).toBeUndefined()

    const custom = TactUiResolver({ prefix: "Ui" })
    expect(custom.resolve("UiTransition")?.name).toBe("TactTransition")
    expect(custom.resolve("UiRating")).toEqual({
      name: "TactRating",
      from: "tact-ui"
    })

    for (const componentName of NUXT_COMPONENT_NAMES) {
      expect(defaultResolver.resolve(componentName)).toEqual({
        name: componentName,
        from: "tact-ui"
      })
    }
  })
})
