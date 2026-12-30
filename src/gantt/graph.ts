import { dateToDayNumber, dayNumberToIso, diffCalendarDays } from "./calendar"
import type {
  GanttCpmNode,
  GanttCpmResult,
  GanttDependency,
  GanttDependencyType,
  GanttDependencyViolation,
  GanttTask,
  GanttVisibleRow
} from "./types"

export const computeVisibleRows = (
  tasks: readonly GanttTask[],
  expandedIds: ReadonlySet<string>
): GanttVisibleRow[] => {
  const byId = new Map<string, GanttTask>()
  const childrenMap = new Map<string, GanttTask[]>()
  const roots: GanttTask[] = []

  for (const task of tasks) byId.set(task.id, task)
  for (const task of tasks) {
    if (task.parentId && byId.has(task.parentId) && task.parentId !== task.id) {
      const list = childrenMap.get(task.parentId) ?? []
      list.push(task)
      childrenMap.set(task.parentId, list)
    } else {
      roots.push(task)
    }
  }

  // Precompute aggregated bounds for summary parents (including collapsed descendants).
  const summaryMemo = new Map<string, { startDay: number; endDay: number; progress: number }>()

  const resolveSummary = (
    task: GanttTask,
    visiting: Set<string>
  ): { startDay: number; endDay: number; progress: number } => {
    const cached = summaryMemo.get(task.id)
    if (cached) return cached
    const children = childrenMap.get(task.id)
    if (!children?.length || visiting.has(task.id)) {
      const startDay = dateToDayNumber(task.start)
      const endDay = task.milestone
        ? startDay
        : Math.max(startDay, dateToDayNumber(task.endExclusive))
      const res = {
        startDay,
        endDay,
        progress: Math.max(0, Math.min(100, task.progress ?? 0))
      }
      summaryMemo.set(task.id, res)
      return res
    }
    visiting.add(task.id)
    let minStart = Number.POSITIVE_INFINITY
    let maxEnd = Number.NEGATIVE_INFINITY
    let totalWeight = 0
    let weightedProgress = 0
    for (const child of children) {
      const agg = resolveSummary(child, visiting)
      if (agg.startDay < minStart) minStart = agg.startDay
      if (agg.endDay > maxEnd) maxEnd = agg.endDay
      const w = Math.max(1, agg.endDay - agg.startDay)
      totalWeight += w
      weightedProgress += agg.progress * w
    }
    visiting.delete(task.id)
    const res = {
      startDay: minStart,
      endDay: Math.max(minStart, maxEnd),
      progress: totalWeight > 0 ? Math.round(weightedProgress / totalWeight) : 0
    }
    summaryMemo.set(task.id, res)
    return res
  }

  const rows: GanttVisibleRow[] = []
  const visited = new Set<string>()

  const walk = (list: readonly GanttTask[], depth: number) => {
    for (const task of list) {
      if (visited.has(task.id)) continue
      visited.add(task.id)
      const children = childrenMap.get(task.id) ?? []
      const hasChildren = children.length > 0
      const expanded = hasChildren && expandedIds.has(task.id)
      const agg = resolveSummary(task, new Set())

      rows.push({
        task,
        depth,
        hasChildren,
        expanded,
        isSummary: hasChildren,
        effectiveStart: hasChildren ? dayNumberToIso(agg.startDay) : task.start,
        effectiveEndExclusive: hasChildren
          ? dayNumberToIso(agg.endDay)
          : task.milestone
            ? task.start
            : task.endExclusive,
        effectiveProgress: hasChildren
          ? agg.progress
          : Math.max(0, Math.min(100, task.progress ?? 0)),
        index: rows.length
      })

      if (hasChildren && expanded) {
        walk(children, depth + 1)
      }
    }
  }

  walk(roots, 0)
  return rows
}

export const computeCriticalPath = (
  tasks: readonly GanttTask[],
  dependencies: readonly GanttDependency[]
): GanttCpmResult => {
  const durationById = new Map<string, number>()
  const outgoing = new Map<string, GanttDependency[]>()
  const incoming = new Map<string, GanttDependency[]>()
  const inDegree = new Map<string, number>()

  for (const task of tasks) {
    const dur = task.milestone ? 0 : Math.max(0, diffCalendarDays(task.start, task.endExclusive))
    durationById.set(task.id, dur)
    outgoing.set(task.id, [])
    incoming.set(task.id, [])
    inDegree.set(task.id, 0)
  }

  for (const dep of dependencies) {
    if (!durationById.has(dep.fromId) || !durationById.has(dep.toId)) continue
    outgoing.get(dep.fromId)!.push(dep)
    incoming.get(dep.toId)!.push(dep)
    inDegree.set(dep.toId, (inDegree.get(dep.toId) ?? 0) + 1)
  }

  // Kahn's topological sort
  const queue: string[] = []
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id)
  }

  const order: string[] = []
  while (queue.length > 0) {
    const id = queue.shift()!
    order.push(id)
    for (const dep of outgoing.get(id) ?? []) {
      const nextDeg = (inDegree.get(dep.toId) ?? 0) - 1
      inDegree.set(dep.toId, nextDeg)
      if (nextDeg === 0) queue.push(dep.toId)
    }
  }

  if (order.length !== tasks.length) {
    const orderedSet = new Set(order)
    const cycleIds = tasks.filter((t) => !orderedSet.has(t.id)).map((t) => t.id)
    return {
      hasCycle: true,
      cycleIds,
      nodes: {},
      criticalIds: new Set<string>(),
      projectDuration: 0
    }
  }

  // Forward pass (ES / EF)
  const es = new Map<string, number>()
  const ef = new Map<string, number>()

  for (const id of order) {
    const dur = durationById.get(id) ?? 0
    let earlyStart = 0
    for (const dep of incoming.get(id) ?? []) {
      const lag = dep.lagDays ?? 0
      const fromEs = es.get(dep.fromId) ?? 0
      const fromEf = ef.get(dep.fromId) ?? 0
      let candidate = 0
      if (dep.type === "FS") candidate = fromEf + lag
      else if (dep.type === "SS") candidate = fromEs + lag
      else if (dep.type === "FF") candidate = fromEf + lag - dur
      if (candidate > earlyStart) earlyStart = candidate
    }
    es.set(id, earlyStart)
    ef.set(id, earlyStart + dur)
  }

  let projectDuration = 0
  for (const finish of ef.values()) {
    if (finish > projectDuration) projectDuration = finish
  }

  // Backward pass (LS / LF)
  const ls = new Map<string, number>()
  const lf = new Map<string, number>()

  for (let i = order.length - 1; i >= 0; i--) {
    const id = order[i]!
    const dur = durationById.get(id) ?? 0
    let lateFinish = projectDuration
    for (const dep of outgoing.get(id) ?? []) {
      const lag = dep.lagDays ?? 0
      const toLs = ls.get(dep.toId) ?? projectDuration
      const toLf = lf.get(dep.toId) ?? projectDuration
      let candidate = projectDuration
      if (dep.type === "FS") candidate = toLs - lag
      else if (dep.type === "SS") candidate = toLs - lag + dur
      else if (dep.type === "FF") candidate = toLf - lag
      if (candidate < lateFinish) lateFinish = candidate
    }
    lf.set(id, lateFinish)
    ls.set(id, lateFinish - dur)
  }

  const nodes: Record<string, GanttCpmNode> = {}
  const criticalIds = new Set<string>()
  for (const id of order) {
    const earlyStart = es.get(id) ?? 0
    const earlyFinish = ef.get(id) ?? 0
    const lateStart = ls.get(id) ?? 0
    const lateFinish = lf.get(id) ?? 0
    const slack = lateStart - earlyStart
    const critical = slack === 0 && projectDuration > 0
    if (critical) criticalIds.add(id)
    nodes[id] = {
      id,
      es: earlyStart,
      ef: earlyFinish,
      ls: lateStart,
      lf: lateFinish,
      slack,
      critical
    }
  }

  return {
    hasCycle: false,
    cycleIds: [],
    nodes,
    criticalIds,
    projectDuration
  }
}

export const validateTaskChange = (
  candidate: GanttTask,
  tasks: readonly GanttTask[],
  dependencies: readonly GanttDependency[]
): GanttDependencyViolation[] => {
  const map = new Map<string, GanttTask>()
  for (const task of tasks) map.set(task.id, task)
  map.set(candidate.id, candidate)

  const violations: GanttDependencyViolation[] = []
  for (const dep of dependencies) {
    if (dep.fromId !== candidate.id && dep.toId !== candidate.id) continue
    const from = map.get(dep.fromId)
    const to = map.get(dep.toId)
    if (!from || !to) continue

    const lag = dep.lagDays ?? 0
    const fromStart = dateToDayNumber(from.start)
    const fromEnd = from.milestone ? fromStart : dateToDayNumber(from.endExclusive)
    const toStart = dateToDayNumber(to.start)
    const toEnd = to.milestone ? toStart : dateToDayNumber(to.endExclusive)

    if (dep.type === "FS" && toStart < fromEnd + lag) {
      violations.push({
        dependency: dep,
        taskId: candidate.id,
        message: `${to.title} must start on or after ${dayNumberToIso(fromEnd + lag)} (FS ${from.title})`
      })
    } else if (dep.type === "SS" && toStart < fromStart + lag) {
      violations.push({
        dependency: dep,
        taskId: candidate.id,
        message: `${to.title} must start on or after ${dayNumberToIso(fromStart + lag)} (SS ${from.title})`
      })
    } else if (dep.type === "FF" && toEnd < fromEnd + lag) {
      violations.push({
        dependency: dep,
        taskId: candidate.id,
        message: `${to.title} must finish on or after ${dayNumberToIso(fromEnd + lag)} (FF ${from.title})`
      })
    }
  }
  return violations
}

export const buildDependencyPath = (
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  type: GanttDependencyType
): string => {
  const gap = 12
  if (type === "FS") {
    if (toX >= fromX + gap) {
      const midX = fromX + (toX - fromX) / 2
      return `M ${fromX} ${fromY} H ${midX} V ${toY} H ${toX}`
    }
    const midY = fromY + (toY >= fromY ? 18 : -18)
    return `M ${fromX} ${fromY} H ${fromX + gap} V ${midY} H ${toX - gap} V ${toY} H ${toX}`
  }
  if (type === "SS") {
    const railX = Math.min(fromX, toX) - gap
    return `M ${fromX} ${fromY} H ${railX} V ${toY} H ${toX}`
  }
  // FF
  const railX = Math.max(fromX, toX) + gap
  return `M ${fromX} ${fromY} H ${railX} V ${toY} H ${toX}`
}
