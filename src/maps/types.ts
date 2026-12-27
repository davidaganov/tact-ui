import type { StyleSpecification } from "maplibre-gl"
import type { UiColor } from "../types"

export type MapColorScheme = "auto" | "light" | "dark"
export type MapBasemapLayer = "auto" | "streets" | "satellite" | "dark"
export type MapStyleInput = string | StyleSpecification

export interface MapMarker {
  id: string
  lng: number
  lat: number
  title: string
  description?: string
  color?: UiColor
}

export interface MapPolyline {
  id: string
  coordinates: readonly (readonly [number, number])[]
  color?: UiColor
  width?: number
  dashed?: boolean
}

export interface MapPolygon {
  id: string
  coordinates: readonly (readonly [number, number])[]
  color?: UiColor
  fillOpacity?: number
}

export interface MapLocationResult {
  label: string
  lng: number
  lat: number
}
