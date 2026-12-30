import type { FlowConnection, FlowGraph, FlowSelection } from "./types"

export const validateFlowConnection = (
  { nodes, edges }: FlowGraph,
  link: FlowConnection,
  preventCycles = false
) => {
  const { source, target, sourceHandle, targetHandle } = link
  if (source === target) return false
  const output = nodes
    .find((n) => n.id === source)
    ?.ports.find((p) => p.id === sourceHandle && p.direction === "output")
  const input = nodes
    .find((n) => n.id === target)
    ?.ports.find((p) => p.id === targetHandle && p.direction === "input")
  if (!input || !output || input.type !== output.type) return false
  if (
    edges.some(
      (e) =>
        e.source === source &&
        e.target === target &&
        e.sourceHandle === sourceHandle &&
        e.targetHandle === targetHandle
    )
  )
    return false
  if (!preventCycles) return true
  const next = new Map<string, string[]>()
  for (const edge of edges) {
    const list = next.get(edge.source) ?? []
    list.push(edge.target)
    next.set(edge.source, list)
  }
  const queue = new Set([target])
  for (const id of queue) {
    if (id === source) return false
    for (const child of next.get(id) ?? []) queue.add(child)
  }
  return true
}
export const removeFlowSelection = (
  { nodes, edges }: FlowGraph,
  selection: FlowSelection
): FlowGraph => {
  const removed = new Set(selection.nodes)
  const links = new Set(selection.edges)
  return {
    nodes: nodes.filter((n) => !removed.has(n.id)),
    edges: edges.filter((e) => !links.has(e.id) && !removed.has(e.source) && !removed.has(e.target))
  }
}
export const flowDragType = "application/x-tact-flow-template"
