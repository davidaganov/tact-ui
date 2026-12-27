import { describe, expect, it, vi } from "vitest"
import { openInStackBlitz, previewLayout } from "../playground/src/stackblitz"
import { resolveUiTheme } from "../src/lib/theme"

describe("StackBlitz previews", () => {
  it("selects a layout appropriate to the component", () => {
    expect(previewLayout("TactButton")).toBe("centered")
    expect(previewLayout("TactDataTable")).toBe("padded")
    expect(previewLayout("TactAppShell")).toBe("fullscreen")
  })

  it("includes the current theme and scheme in the exported sandbox", () => {
    const submit = vi.spyOn(HTMLFormElement.prototype, "submit").mockImplementation(() => {})
    const theme = resolveUiTheme({ preset: "bold" })
    try {
      openInStackBlitz({
        title: "Button",
        component: "TactButton",
        appCode: "<template><TactButton /></template>",
        theme,
        dark: true
      })
      const form = submit.mock.instances[0] as unknown as HTMLFormElement
      const fields = new FormData(form)
      const settings = JSON.parse(String(fields.get("project[files][src/preview-settings.json]")))
      expect(settings).toEqual({ theme, dark: true, layout: "centered" })
      expect(fields.get("project[files][src/Sandbox.vue]")).toContain("TactProvider")
      expect(fields.get("project[files][src/App.vue]")).toContain("TactButton")
    } finally {
      submit.mockRestore()
    }
  })
})
