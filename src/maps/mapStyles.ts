import type { StyleSpecification } from "maplibre-gl"
import type { MapStyleInput } from "./types"

export const DEFAULT_LIGHT_STYLE: MapStyleInput = "https://tiles.openfreemap.org/styles/positron"
export const DEFAULT_DARK_STYLE: MapStyleInput = "https://tiles.openfreemap.org/styles/dark"

export const DEFAULT_SATELLITE_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    satellite: {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
      ],
      tileSize: 256,
      attribution: "Tiles &copy; Esri"
    }
  },
  layers: [
    {
      id: "satellite",
      type: "raster",
      source: "satellite"
    }
  ]
}
