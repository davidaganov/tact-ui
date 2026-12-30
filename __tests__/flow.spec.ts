import { describe, expect, it } from "vitest"
import { createSSRApp, h } from "vue"
import { renderToString } from "vue/server-renderer"
import {
  type FlowGraph,
  removeFlowSelection,
  TactFlowCanvas,
  validateFlowConnection
} from "../src/flow"

const graph: FlowGraph = {
  nodes: ["a", "b", "c"].map((id) => ({
    id,
    label: id,
    type: "task",
    position: { x: 0, y: 0 },
    ports: [
      { id: "in", type: "text", direction: "input" },
      { id: "out", type: "text", direction: "output" },
      { id: "num", type: "number", direction: "input" }
    ]
  })),
  edges: []
}
const link = (source: string, target: string) => ({
  id: source + target,
  source,
  target,
  sourceHandle: "out",
  targetHandle: "in"
})
graph.edges = [link("a", "b"), link("b", "c")]
describe("Flow", () => {
  it("rejects invalid endpoints, types, loops and duplicate wires", () => {
    for (const edge of [
      link("a", "a"),
      link("a", "b"),
      link("a", "missing"),
      { ...link("a", "c"), targetHandle: "num" },
      { ...link("a", "c"), sourceHandle: "in" }
    ])
      expect(validateFlowConnection(graph, edge)).toBe(false)
    expect(validateFlowConnection(graph, link("a", "c"), true)).toBe(true)
    expect(validateFlowConnection(graph, link("c", "a"))).toBe(true)
    expect(validateFlowConnection(graph, link("c", "a"), true)).toBe(false)
  })
  it("deletes incident edges atomically and preserves the serializable original", () => {
    const saved = JSON.stringify(graph)
    const result = removeFlowSelection(graph, { nodes: ["b"], edges: [] })
    expect(result.edges).toEqual([])
    expect(result.nodes.map((n) => n.id)).toEqual(["a", "c"])
    expect(JSON.parse(saved)).toEqual(graph)
  })
  it("renders a deterministic shell without mounting the engine", async () => {
    const render = () => renderToString(createSSRApp({ render: () => h(TactFlowCanvas, graph) }))
    const html = await render()
    expect(html).toContain("data-ui-flow")
    expect(html).not.toContain("vue-flow__pane")
    expect(await render()).toBe(html)
  })
})
