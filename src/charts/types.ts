export type ChartColorRole = "primary" | "secondary" | "success" | "warning" | "danger" | "info"

export type ChartRenderer = "svg" | "canvas"

export type ChartSkeletonType =
  "area" | "bar" | "line" | "donut" | "gauge" | "radar" | "funnel" | "heatmap" | "sparkline"

export interface ChartExport {
  format: "png" | "svg"
  dataUrl: string
}

export interface ChartSeries {
  key: string
  label: string
  data: readonly number[]
  color?: ChartColorRole | string
}

export interface DonutDatum {
  name: string
  value: number
  color?: ChartColorRole | string
}

export type HeatmapEntry = readonly [string, number]

export interface RadarIndicator {
  name: string
  max: number
}

export interface RadarSeries {
  name: string
  values: readonly number[]
  color?: ChartColorRole | string
}

export interface FunnelDatum {
  name: string
  value: number
  color?: ChartColorRole | string
}

export interface ChartThemePalette {
  primary: string
  secondary: string
  success: string
  warning: string
  danger: string
  info: string
  surface: string
  border: string
  fg: string
  muted: string
  fontFamily: string
  displayFontFamily: string
  headingWeight: number
  tooltipRadius: number
  barRadius: number
  cellRadius: number
  isSharp: boolean
  roundCap: boolean
  legendIcon: "rect" | "circle" | "roundRect"
  symbolShape: "rect" | "circle"
  animationDuration: number
  borderWidth: number
  lineWidth: number
  gridLineType: "solid" | "dashed"
  areaOpacity: number
  glass: boolean
}
