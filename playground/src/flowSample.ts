import type { FlowGraph, FlowTemplate } from "../../src/flow"

const palette: FlowTemplate[] = [
  {
    type: "request",
    label: "Request",
    icon: "01",
    description: "Submit a draft",
    ports: [{ id: "out", type: "review", direction: "output" }]
  },
  {
    type: "review",
    label: "Review",
    icon: "02",
    description: "Team lead",
    ports: [
      { id: "in", type: "review", direction: "input" },
      { id: "out", type: "review", direction: "output" }
    ]
  },
  {
    type: "publish",
    label: "Publish",
    icon: "03",
    description: "Release changes",
    ports: [{ id: "in", type: "review", direction: "input" }]
  }
]
export const approval: FlowGraph & { palette: FlowTemplate[] } = {
  palette,
  nodes: palette.map((item, i) => ({ ...item, id: item.type, position: { x: i * 230, y: 120 } })),
  edges: ["request", "review"].map((source, i) => ({
    id: "link-" + i,
    source,
    target: i ? "publish" : "review",
    sourceHandle: "out",
    targetHandle: "in",
    label: i ? "Approved" : "Draft"
  }))
}
