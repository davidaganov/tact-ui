export interface FlowPosition {
  x: number
  y: number
}
export interface FlowViewport extends FlowPosition {
  zoom: number
}
export interface FlowPort {
  id: string
  direction: "input" | "output"
  type: string
  label?: string
}
export interface FlowTemplate {
  type: string
  label: string
  description?: string
  icon?: string
  status?: string
  error?: string
  ports: FlowPort[]
  data?: Record<string, unknown>
}
export interface FlowNode extends FlowTemplate {
  id: string
  position: FlowPosition
}
export interface FlowConnection {
  source: string
  sourceHandle: string
  target: string
  targetHandle: string
}
export interface FlowEdge extends FlowConnection {
  id: string
  label?: string
  curve?: "bezier" | "step"
  animated?: boolean
}
export interface FlowGraph {
  nodes: FlowNode[]
  edges: FlowEdge[]
}
export interface FlowChange extends FlowGraph {
  action: "insert" | "connect" | "move" | "delete"
}
export interface FlowSelection {
  nodes: string[]
  edges: string[]
}
