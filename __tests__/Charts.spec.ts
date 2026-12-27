import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { createSSRApp, h } from "vue"
import { renderToString } from "vue/server-renderer"
import {
  hexWithAlpha,
  resolveSeriesColor,
  TactAreaChart,
  TactBarChart,
  TactDonutChart,
  TactLineChart
} from "../src/charts"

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
        tooltipRadius: 8
      })
    ).toBe("#112233")
  })
})
