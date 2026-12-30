export type GanttScale = "day" | "week" | "month" | "quarter"

export type GanttDependencyType = "FS" | "SS" | "FF"

export type GanttTaskColor = "primary" | "secondary" | "success" | "warning" | "danger" | "info"

export interface GanttTask {
  id: string
  parentId?: string | null
  title: string
  /** Inclusive calendar start date in YYYY-MM-DD format. */
  start: string
  /** Exclusive calendar end date in YYYY-MM-DD format. Equal to start for milestones. */
  endExclusive: string
  /** Completion percentage from 0 to 100. */
  progress?: number
  milestone?: boolean
  color?: GanttTaskColor
  assignee?: string
  readonly?: boolean
}

export interface GanttDependency {
  id: string
  fromId: string
  toId: string
  type: GanttDependencyType
  /** Optional lag (positive) or lead (negative) in calendar days. */
  lagDays?: number
}

export interface GanttVisibleRow {
  task: GanttTask
  depth: number
  hasChildren: boolean
  expanded: boolean
  isSummary: boolean
  effectiveStart: string
  effectiveEndExclusive: string
  effectiveProgress: number
  index: number
}

export interface GanttCpmNode {
  id: string
  es: number
  ef: number
  ls: number
  lf: number
  slack: number
  critical: boolean
}

export interface GanttCpmResult {
  hasCycle: boolean
  cycleIds: string[]
  nodes: Record<string, GanttCpmNode>
  criticalIds: Set<string>
  projectDuration: number
}

export interface GanttTaskChangePayload {
  task: GanttTask
  previous: GanttTask
  reason: "drag" | "resize-start" | "resize-end" | "keyboard"
}

export interface GanttDependencyViolation {
  dependency: GanttDependency
  taskId: string
  message: string
}

export interface GanttScaleTick {
  key: string
  label: string
  startDay: number
  spanDays: number
  isWeekend?: boolean
}
