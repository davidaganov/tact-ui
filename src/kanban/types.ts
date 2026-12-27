import type { UiColor } from "../types"

export type KanbanDragEffect = "smooth" | "none"
export type KanbanSwimlaneMode = "none" | "priority" | "assignee"

export interface KanbanCard {
  id: string
  title: string
  description?: string
  priority?: "low" | "medium" | "high"
  priorityLabel?: string
  tags?: readonly string[]
  assignee?: string
}

export interface KanbanColumn {
  id: string
  title: string
  color?: UiColor
  wipLimit?: number
  cards: KanbanCard[]
}

export interface KanbanMovePayload {
  card: KanbanCard
  fromColumnId: string
  toColumnId: string
  toIndex: number
}
