import { describe, expect, it } from "vitest"
import { buildCatalog } from "../scripts/component-catalog.mjs"

describe("component catalog for the docs and the playground", () => {
  const catalog = new Map(buildCatalog().map((entry) => [entry.name, entry]))
  const propsOf = (name: string) =>
    new Map(catalog.get(name)?.props.map((prop) => [prop.name, prop]))

  it("reads props declared through interfaces and `Partial`", () => {
    const props = propsOf("TactProvider")
    expect([...props.keys()]).toEqual(
      expect.arrayContaining(["locale", "tooltipDelayDuration", "typography", "preset", "accent"])
    )
    expect(props.get("preset")).toMatchObject({ required: false })
    expect(props.get("preset")?.type).toContain('"soft"')
  })

  it("reads inline props with their defaults", () => {
    expect(propsOf("TactDataTable").get("columns")).toMatchObject({ required: true })
    expect(propsOf("TactDataTable").get("skeletonRows")).toMatchObject({ initial: "5" })
  })

  it("lists real slots only", () => {
    expect(catalog.get("TactButton")?.slots).toEqual(["default", "icon-left", "icon-right"])
    expect(catalog.get("TactDataTable")?.slots).toContain("`cell-${col.key}`")
  })

  it("extracts exposed methods, data attributes, and CSS tokens", () => {
    expect(catalog.get("TactScrollBlock")?.methods).toEqual(
      expect.arrayContaining(["scrollToBottom", "contentElement"])
    )
    expect(catalog.get("TactDrawer")?.dataAttributes).toContain("data-ui-modal")
    expect(catalog.get("TactButton")?.cssTokens).toEqual(
      expect.arrayContaining(["--ui-button-height-md", "--ui-button-radius"])
    )
  })
})
