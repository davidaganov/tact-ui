import { describe, expect, it } from "vitest"
import { h } from "vue"
import { renderToString } from "vue/server-renderer"
import { diagramSamples } from "../playground/src/diagramSamples"
import { TactDiagram } from "../src/diagrams"
import { renderDiagram, validate } from "../src/diagrams/render"

describe("Diagrams", () => {
  it("keeps a readable SSR fallback", async () => {
    const source = diagramSamples.Sequence
    expect(await renderToString(h(TactDiagram, { source }))).toContain("sequenceDiagram")
  })
  it("accepts all six supported grammars", () => {
    for (const source of Object.values(diagramSamples)) expect(validate(source)).toBe(source)
  })
  it("rejects configuration, external actions and oversized sources before rendering", () => {
    for (const input of [
      "%%{init: {}}%%",
      "click A callback",
      "A[https://example.org]",
      "A".repeat(50001),
      "classDef x fill:url(external)"
    ]) {
      expect(() => validate("flowchart LR\n" + input)).toThrow()
    }
  })
  it("skips cancelled queue entries", async () => {
    const controller = new AbortController()
    const pending = renderDiagram(diagramSamples.ER, [], controller.signal)
    controller.abort()
    await expect(pending).rejects.toMatchObject({ name: "AbortError" })
  })
})
