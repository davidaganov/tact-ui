import { mount } from "@vue/test-utils"
import { afterEach, describe, expect, it } from "vitest"
import { defineComponent } from "vue"
import { useTheme } from "../src"

describe("useTheme", () => {
  afterEach(() => {
    document.documentElement.classList.remove("dark", "ui-theme-transitioning")
    document.documentElement.style.removeProperty("--ui-primary")
  })

  it("toggles dark mode and updates --ui-primary accent token", () => {
    let api!: ReturnType<typeof useTheme>

    const Host = defineComponent({
      setup() {
        api = useTheme({ storageKey: false, animate: false })
        return () => null
      }
    })

    const wrapper = mount(Host)

    expect(api.isDark.value).toBe(false)
    expect(document.documentElement.classList.contains("dark")).toBe(false)

    api.toggleTheme()
    expect(api.isDark.value).toBe(true)
    expect(document.documentElement.classList.contains("dark")).toBe(true)

    api.setAccent("#2563eb")
    expect(api.accent.value).toBe("#2563eb")
    expect(document.documentElement.style.getPropertyValue("--ui-primary")).toContain("#2563eb")

    api.resetAccent()
    expect(api.accent.value).toBe(api.defaultAccent)

    wrapper.unmount()
  })
})
