import type { GanttDependency, GanttTask } from "../../src/gantt"

export const releasePlanTasks: GanttTask[] = [
  {
    id: "phase-design",
    title: "Design & Spec",
    start: "2026-04-01",
    endExclusive: "2026-04-08",
    color: "info"
  },
  {
    id: "t-rfc",
    parentId: "phase-design",
    title: "Architecture RFC",
    start: "2026-04-01",
    endExclusive: "2026-04-04",
    progress: 100,
    color: "info"
  },
  {
    id: "t-tokens",
    parentId: "phase-design",
    title: "Design tokens & a11y",
    start: "2026-04-04",
    endExclusive: "2026-04-08",
    progress: 85,
    color: "info"
  },
  {
    id: "phase-build",
    title: "Implementation",
    start: "2026-04-08",
    endExclusive: "2026-04-20",
    color: "primary"
  },
  {
    id: "t-core",
    parentId: "phase-build",
    title: "Core engine & virtualization",
    start: "2026-04-08",
    endExclusive: "2026-04-15",
    progress: 65,
    color: "primary"
  },
  {
    id: "t-ui",
    parentId: "phase-build",
    title: "Interactive controls & SVG",
    start: "2026-04-13",
    endExclusive: "2026-04-20",
    progress: 40,
    color: "primary"
  },
  {
    id: "t-docs",
    parentId: "phase-build",
    title: "Playground & README",
    start: "2026-04-10",
    endExclusive: "2026-04-14",
    progress: 50,
    color: "secondary"
  },
  {
    id: "t-qa",
    title: "Playwright & axe audit",
    start: "2026-04-20",
    endExclusive: "2026-04-24",
    progress: 20,
    color: "warning"
  },
  {
    id: "m-release",
    title: "v2.0 Release",
    start: "2026-04-24",
    endExclusive: "2026-04-24",
    milestone: true,
    color: "success"
  }
]

export const releasePlanDependencies: GanttDependency[] = [
  { id: "dep-1", fromId: "t-rfc", toId: "t-tokens", type: "FS" },
  { id: "dep-2", fromId: "t-tokens", toId: "t-core", type: "FS" },
  { id: "dep-3", fromId: "t-core", toId: "t-ui", type: "FS", lagDays: -2 },
  { id: "dep-4", fromId: "t-core", toId: "t-docs", type: "SS", lagDays: 2 },
  { id: "dep-5", fromId: "t-ui", toId: "t-qa", type: "FS" },
  { id: "dep-6", fromId: "t-qa", toId: "m-release", type: "FS" }
]
