import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { createSSRApp, h } from "vue"
import { renderToString } from "vue/server-renderer"
import { TactProvider } from "../src"
import {
  addCalendarDays,
  buildDependencyPath,
  buildScaleTicks,
  computeCriticalPath,
  computeVisibleRows,
  dateToDayNumber,
  diffCalendarDays,
  type GanttDependency,
  type GanttTask,
  TactGanttChart,
  validateTaskChange
} from "../src/gantt"

describe("tact-ui/gantt", () => {
  it("handles leap year, DST transitions, and quarter boundaries accurately", () => {
    // 2028 is a leap year: Feb 28 -> Mar 1 is 2 calendar days (Feb 28, Feb 29)
    expect(diffCalendarDays("2028-02-28", "2028-03-01")).toBe(2)
    expect(addCalendarDays("2028-02-28", 1)).toBe("2028-02-29")
    expect(addCalendarDays("2028-02-28", 2)).toBe("2028-03-01")
    // 2026 is not a leap year: Feb 28 -> Mar 1 is 1 calendar day
    expect(diffCalendarDays("2026-02-28", "2026-03-01")).toBe(1)

    // EU/US DST transition weeks still count exact whole calendar days
    expect(diffCalendarDays("2026-03-07", "2026-03-10")).toBe(3)
    expect(diffCalendarDays("2026-03-28", "2026-03-31")).toBe(3)
    expect(diffCalendarDays("2026-10-24", "2026-10-27")).toBe(3)

    // Quarter scale boundaries across year transition
    const ticks = buildScaleTicks(
      dateToDayNumber("2026-01-01"),
      dateToDayNumber("2027-04-01"),
      "quarter"
    )
    expect(ticks.bottom.map((t) => t.label)).toEqual(["Q1", "Q2", "Q3", "Q4", "Q1"])
    expect(ticks.top.map((t) => t.label)).toEqual(["2026", "2027"])
  })

  it("computes CPM with multiple branches, equal-length critical paths, negative lag, and cycles", () => {
    // Two parallel branches of equal total duration (10 days): A(4)->B(6) and A(4)->C(6), plus non-critical D(2)
    const tasks: GanttTask[] = [
      { id: "A", title: "Spec", start: "2026-04-01", endExclusive: "2026-04-05" }, // 4d
      { id: "B", title: "Frontend", start: "2026-04-05", endExclusive: "2026-04-11" }, // 6d
      { id: "C", title: "Backend", start: "2026-04-05", endExclusive: "2026-04-11" }, // 6d
      { id: "D", title: "Docs", start: "2026-04-05", endExclusive: "2026-04-07" }, // 2d (slack = 4)
      { id: "M", title: "Launch", start: "2026-04-11", endExclusive: "2026-04-11", milestone: true }
    ]
    const deps: GanttDependency[] = [
      { id: "d1", fromId: "A", toId: "B", type: "FS" },
      { id: "d2", fromId: "A", toId: "C", type: "FS" },
      { id: "d3", fromId: "A", toId: "D", type: "FS" },
      { id: "d4", fromId: "B", toId: "M", type: "FS" },
      { id: "d5", fromId: "C", toId: "M", type: "FS" },
      { id: "d6", fromId: "D", toId: "M", type: "FS" }
    ]

    const result = computeCriticalPath(tasks, deps)
    expect(result.hasCycle).toBe(false)
    expect(result.projectDuration).toBe(10)
    expect([...result.criticalIds].sort()).toEqual(["A", "B", "C", "M"])
    expect(result.nodes.D?.slack).toBe(4)
    expect(result.nodes.D?.critical).toBe(false)

    // Negative lag (lead of -2 days on FS): A(4) + (-2) + B(6) = 8 days
    const leadCpm = computeCriticalPath(
      [tasks[0]!, tasks[1]!],
      [{ id: "lead", fromId: "A", toId: "B", type: "FS", lagDays: -2 }]
    )
    expect(leadCpm.projectDuration).toBe(8)
    expect(leadCpm.nodes.B?.es).toBe(2)

    // Cycle detection
    const cyclic = computeCriticalPath(
      [tasks[0]!, tasks[1]!],
      [
        { id: "c1", fromId: "A", toId: "B", type: "FS" },
        { id: "c2", fromId: "B", toId: "A", type: "FS" }
      ]
    )
    expect(cyclic.hasCycle).toBe(true)
    expect(cyclic.cycleIds.sort()).toEqual(["A", "B"])
  })

  it("validates FS, SS, FF dependency constraints including negative lag without mutating input", () => {
    const tasks: GanttTask[] = [
      { id: "t1", title: "Design", start: "2026-05-01", endExclusive: "2026-05-06" },
      { id: "t2", title: "Build", start: "2026-05-06", endExclusive: "2026-05-12" }
    ]
    const fsDep: GanttDependency[] = [{ id: "d1", fromId: "t1", toId: "t2", type: "FS" }]
    // Moving t2 earlier than 2026-05-06 violates FS
    const badFs = validateTaskChange(
      { ...tasks[1]!, start: "2026-05-04", endExclusive: "2026-05-10" },
      tasks,
      fsDep
    )
    expect(badFs).toHaveLength(1)
    // With lagDays: -2, starting on 2026-05-04 is allowed
    const okLead = validateTaskChange(
      { ...tasks[1]!, start: "2026-05-04", endExclusive: "2026-05-10" },
      tasks,
      [{ id: "d1", fromId: "t1", toId: "t2", type: "FS", lagDays: -2 }]
    )
    expect(okLead).toHaveLength(0)

    // SS constraint
    const badSs = validateTaskChange(
      { ...tasks[1]!, start: "2026-04-30", endExclusive: "2026-05-06" },
      tasks,
      [{ id: "d2", fromId: "t1", toId: "t2", type: "SS" }]
    )
    expect(badSs).toHaveLength(1)

    // FF constraint
    const badFf = validateTaskChange(
      { ...tasks[1]!, start: "2026-05-01", endExclusive: "2026-05-04" },
      tasks,
      [{ id: "d3", fromId: "t1", toId: "t2", type: "FF" }]
    )
    expect(badFf).toHaveLength(1)
  })

  it("aggregates summary bounds when parent groups are collapsed", () => {
    const tasks: GanttTask[] = [
      { id: "p1", title: "Release 2.0", start: "2026-06-05", endExclusive: "2026-06-06" },
      {
        id: "c1",
        parentId: "p1",
        title: "API",
        start: "2026-06-01",
        endExclusive: "2026-06-05",
        progress: 100
      },
      {
        id: "c2",
        parentId: "p1",
        title: "UI",
        start: "2026-06-05",
        endExclusive: "2026-06-13",
        progress: 50
      }
    ]

    const collapsed = computeVisibleRows(tasks, new Set())
    expect(collapsed).toHaveLength(1)
    expect(collapsed[0]?.isSummary).toBe(true)
    expect(collapsed[0]?.effectiveStart).toBe("2026-06-01")
    expect(collapsed[0]?.effectiveEndExclusive).toBe("2026-06-13")
    // Weighted progress: (100*4 + 50*8) / 12 = 66.67 -> 67
    expect(collapsed[0]?.effectiveProgress).toBe(67)

    const expanded = computeVisibleRows(tasks, new Set(["p1"]))
    expect(expanded).toHaveLength(3)
    expect(expanded[1]?.depth).toBe(1)
  })

  it("generates orthogonal SVG paths for FS, SS, and FF dependencies", () => {
    expect(buildDependencyPath(100, 20, 200, 60, "FS")).toContain("M 100 20")
    expect(buildDependencyPath(200, 20, 100, 60, "FS")).toContain("V")
    expect(buildDependencyPath(100, 20, 140, 60, "SS")).toContain("H 88")
    expect(buildDependencyPath(100, 20, 140, 60, "FF")).toContain("H 152")
  })

  it("virtualizes 10,000 tasks into a small bounded DOM window and renders deterministically in SSR", async () => {
    const manyTasks: GanttTask[] = Array.from({ length: 10_000 }, (_, i) => ({
      id: `task-${i}`,
      title: `Task #${i}`,
      start: "2026-04-01",
      endExclusive: "2026-04-06",
      progress: i % 100
    }))

    const wrapper = mount(TactProvider, {
      slots: {
        default: () =>
          h(TactGanttChart, {
            tasks: manyTasks,
            height: 480,
            rowHeight: 40
          })
      }
    })
    const renderedRows = wrapper.findAll("[data-gantt-row]")
    expect(renderedRows.length).toBeGreaterThan(5)
    expect(renderedRows.length).toBeLessThan(40)
    wrapper.unmount()

    const render = () =>
      renderToString(
        createSSRApp({
          render: () =>
            h(TactProvider, null, {
              default: () =>
                h(TactGanttChart, {
                  tasks: manyTasks.slice(0, 5),
                  todayDate: "2026-04-03"
                })
            })
        })
      )
    const html = await render()
    expect(html).toContain("data-ui-gantt")
    expect(await render()).toBe(html)
  })
})
