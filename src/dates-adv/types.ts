import type { UiColor } from "../types"

export type SchedulerView = "week" | "day" | "month" | "timeline" | "agenda"
export type SchedulerDragEffect = "smooth" | "none"

export interface SchedulerResource {
  id: string
  name: string
  role?: string
  color?: UiColor
}

export interface SchedulerEvent {
  id: string
  title: string
  date: string
  startHour: number
  durationHours?: number
  color?: UiColor
  location?: string
  description?: string
  resourceId?: string
}

export interface SchedulerEventMovePayload {
  event: SchedulerEvent
  date: string
  startHour: number
  resourceId?: string
}

export interface SchedulerEventResizePayload {
  event: SchedulerEvent
  durationHours: number
}
