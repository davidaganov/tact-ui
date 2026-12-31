import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { createSSRApp, h } from "vue"
import { renderToString } from "vue/server-renderer"
import { contrastRatio } from "../src"
import {
  hexWithAlpha,
  resolveSeriesColor,
  TactAreaChart,
  TactBarChart,
  TactChartCanvas,
  TactDonutChart,
  TactHeatmapChart,
  TactLineChart
} from "../src/charts"
import { contrastOnColor } from "../src/charts/useChartTheme"

describe("tact-ui/charts", () => {
  const labels = ["Jun 1", "Jun 3", "Jun 5"]
  const series = [
    { key: "desktop", label: "Desktop", color: "primary" as const, data: [120, 260, 190] },
    { key: "mobile", label: "Mobile", color: "secondary" as const, data: [80, 140, 110] }
  ]

  it("mounts Area, Bar, Line, and Donut charts with accessible img roles", () => {
    const area = mount(TactAreaChart, { props: { labels, series, ariaLabel: "Visits area" } })
    expect(area.find('[role="img"]').attributes("aria-label")).toBe("Visits area")
    area.unmount()

    const bar = mount(TactBarChart, { props: { labels, series, ariaLabel: "Revenue bar" } })
    expect(bar.find('[role="img"]').attributes("aria-label")).toBe("Revenue bar")
    bar.unmount()

    const line = mount(TactLineChart, { props: { labels, series, ariaLabel: "Trend line" } })
    expect(line.find('[role="img"]').attributes("aria-label")).toBe("Trend line")
    line.unmount()

    const donut = mount(TactDonutChart, {
      props: {
        data: [
          { name: "Direct", value: 60, color: "primary" },
          { name: "Organic", value: 40, color: "secondary" }
        ],
        ariaLabel: "Sources donut"
      }
    })
    expect(donut.find('[role="img"]').attributes("aria-label")).toBe("Sources donut")
    donut.unmount()
  })

  it("shows the year of the newest entry in the heatmap", async () => {
    const wrapper = mount(TactHeatmapChart, {
      props: {
        data: [
          ["2027-01-02", 3],
          ["2026-12-31", 5]
        ]
      }
    })
    const range = () =>
      (wrapper.getComponent(TactChartCanvas).props("option") as { calendar: { range: unknown } })
        .calendar.range
    expect(range()).toBe("2027")
    await wrapper.setProps({ range: ["2026-12-01", "2027-01-31"] })
    expect(range()).toEqual(["2026-12-01", "2027-01-31"])
    wrapper.unmount()
  })

  it("passes the exported picture on", () => {
    const wrapper = mount(TactAreaChart, { props: { labels, series, exportable: true } })
    const picture = { format: "svg", dataUrl: "data:image/svg+xml,x" } as const
    wrapper.getComponent(TactChartCanvas).vm.$emit("export", picture)
    expect(wrapper.emitted("export")).toEqual([[picture]])
    wrapper.unmount()
  })

  it("writes on a color in the text color that is easier to read", () => {
    for (const color of ["#4f62d6", "#16a34a", "#f59e0b", "#38bdf8", "#dc3545", "#ffffff"]) {
      const other = contrastOnColor(color) === "#ffffff" ? "#0f172a" : "#ffffff"
      expect(contrastRatio(color, contrastOnColor(color)), color).toBeGreaterThan(
        contrastRatio(color, other)
      )
    }
  })

  it("renders safely under SSR without touching window", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => h(TactAreaChart, { labels, series, height: "200px" })
      })
    )
    expect(html).toContain('role="img"')
    expect(html).toContain("height:200px")
  })

  it("converts hex colors to rgba and resolves series palette roles", () => {
    expect(hexWithAlpha("#3b82f6", 0.4)).toBe("rgba(59, 130, 246, 0.4)")
    expect(
      resolveSeriesColor("primary", 0, {
        primary: "#112233",
        secondary: "#445566",
        success: "#16a34a",
        warning: "#d97706",
        danger: "#dc2626",
        info: "#0284c7",
        surface: "#ffffff",
        border: "#e4e4e7",
        fg: "#18181b",
        muted: "#71717a",
        fontFamily: "sans-serif",
        displayFontFamily: "sans-serif",
        headingWeight: 700,
        tooltipRadius: 8,
        barRadius: 6,
        cellRadius: 3,
        isSharp: false,
        roundCap: true,
        legendIcon: "circle",
        symbolShape: "circle",
        animationDuration: 450,
        borderWidth: 1,
        lineWidth: 2,
        gridLineType: "dashed",
        areaOpacity: 0.28,
        glass: false
      })
    ).toBe("#112233")
  })
})
