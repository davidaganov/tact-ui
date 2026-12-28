<script setup lang="ts">
import { type GeoJSONSource, Map as MapLibreMap, Marker, Popup, setWorkerUrl } from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { Layers, LocateFixed, MapPin, Minus, Navigation, Plus } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import TactStatusBadge from "../components/ui/TactStatusBadge.vue"
import { useUiKitConfig } from "../composables/useUiKitConfig"
import { colorClasses, toneStyle } from "../lib/appearance"
import MapSearchBar from "./MapSearchBar.vue"
import { DEFAULT_DARK_STYLE, DEFAULT_LIGHT_STYLE, DEFAULT_SATELLITE_STYLE } from "./mapStyles"
import type {
  MapBasemapLayer,
  MapColorScheme,
  MapLocationResult,
  MapMarker,
  MapPolygon,
  MapPolyline,
  MapStyleInput
} from "./types"

const props = withDefaults(
  defineProps<{
    center?: readonly [number, number]
    zoom?: number
    height?: string
    scheme?: MapColorScheme
    markers?: readonly MapMarker[]
    polylines?: readonly MapPolyline[]
    polygons?: readonly MapPolygon[]
    cluster?: boolean
    searchable?: boolean
    showLayerSwitcher?: boolean
    showGeolocate?: boolean
    lightStyle?: MapStyleInput
    darkStyle?: MapStyleInput
    interactive?: boolean
    showControls?: boolean
    /**
     * MapLibre 6 cannot find its worker in a bundle, so the app has to say where it is:
     * `import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"`
     */
    workerUrl?: string
    ariaLabel?: string
  }>(),
  {
    center: () => [13.405, 52.52] as const,
    zoom: 11,
    height: "340px",
    scheme: "auto",
    markers: () => [],
    polylines: () => [],
    polygons: () => [],
    cluster: false,
    searchable: true,
    showLayerSwitcher: true,
    showGeolocate: true,
    lightStyle: undefined,
    darkStyle: undefined,
    interactive: true,
    showControls: true,
    workerUrl: undefined,
    ariaLabel: undefined
  }
)

const emit = defineEmits<{
  "marker-click": [marker: MapMarker]
  "select-location": [location: MapLocationResult]
  geolocate: [coords: { lng: number; lat: number }]
  move: [payload: { center: [number, number]; zoom: number }]
  load: []
}>()

const { messages } = useUiKitConfig()
const mapText = computed(() => messages.value.maps)
const mapLabel = computed(() => props.ariaLabel ?? mapText.value?.label ?? "Interactive map")
const layerOptions = computed<{ value: MapBasemapLayer; label: string }[]>(() => [
  { value: "auto", label: mapText.value?.layerAuto ?? "Auto" },
  { value: "streets", label: mapText.value?.layerStreets ?? "Streets" },
  { value: "satellite", label: mapText.value?.layerSatellite ?? "Satellite" },
  { value: "dark", label: mapText.value?.layerDark ?? "Dark" }
])
const rootRef = ref<HTMLElement | null>(null)
const containerRef = ref<HTMLElement | null>(null)
const detectedDark = ref(false)
const activeLayer = ref<MapBasemapLayer>("auto")
const mapAvailable = ref(true)
const selectedMarkerId = ref<string | null>(null)
const locating = ref(false)

let mapInstance: MapLibreMap | null = null
let activeMarkers: Marker[] = []
let userLocationMarker: Marker | null = null
let schemeObserver: MutationObserver | null = null

const isDark = computed(() => {
  if (activeLayer.value === "dark") return true
  if (activeLayer.value === "streets" || activeLayer.value === "satellite") return false
  return props.scheme === "auto" ? detectedDark.value : props.scheme === "dark"
})

const resolvedStyle = computed<MapStyleInput>(() => {
  if (activeLayer.value === "satellite") return DEFAULT_SATELLITE_STYLE
  if (activeLayer.value === "streets") return props.lightStyle ?? DEFAULT_LIGHT_STYLE
  if (activeLayer.value === "dark") return props.darkStyle ?? DEFAULT_DARK_STYLE
  return isDark.value
    ? (props.darkStyle ?? DEFAULT_DARK_STYLE)
    : (props.lightStyle ?? DEFAULT_LIGHT_STYLE)
})

const selectedMarker = computed(
  () => props.markers.find((marker) => marker.id === selectedMarkerId.value) ?? null
)

const resolveCssColor = (token: string, fallback: string) => {
  if (!rootRef.value || typeof document === "undefined") return fallback
  const probe = document.createElement("span")
  probe.style.position = "absolute"
  probe.style.visibility = "hidden"
  probe.style.color = `var(${token})`
  rootRef.value.appendChild(probe)
  const raw = getComputedStyle(probe).color || fallback
  probe.remove()
  if (/^(#|rgb\(|rgba\(|hsl\(|hsla\()/i.test(raw)) return raw
  try {
    const canvas = document.createElement("canvas")
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext("2d")
    if (!ctx) return fallback
    ctx.fillStyle = raw
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return `rgb(${r}, ${g}, ${b})`
  } catch {
    return fallback
  }
}

const detectScheme = () => {
  if (typeof document === "undefined") return
  const scope = rootRef.value?.closest("[data-ui-scope]") ?? document.documentElement
  const attr =
    scope.getAttribute("data-theme") ?? document.documentElement.getAttribute("data-theme")
  if (attr === "dark" || attr === "light") {
    detectedDark.value = attr === "dark"
    return
  }
  detectedDark.value =
    scope.classList.contains("dark") || document.documentElement.classList.contains("dark")
}

const hasWebGL = () => {
  if (typeof document === "undefined") return false
  try {
    const canvas = document.createElement("canvas")
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"))
  } catch {
    return false
  }
}

const clearMarkers = () => {
  for (const marker of activeMarkers) marker.remove()
  activeMarkers = []
}

const syncShapesAndClusters = () => {
  const map = mapInstance
  if (!map || !map.isStyleLoaded()) return

  const primaryColor = resolveCssColor("--ui-primary", "#4f46e5")
  const surfaceColor = resolveCssColor("--ui-surface", "#ffffff")

  // 1. Polygons
  const polygonFeatures = props.polygons.map((poly) => {
    const ring = [...poly.coordinates]
    const first = ring[0]
    const last = ring[ring.length - 1]
    if (first && last && (first[0] !== last[0] || first[1] !== last[1])) ring.push(first)
    return {
      type: "Feature" as const,
      properties: {
        id: poly.id,
        color: resolveCssColor(`--ui-${poly.color ?? "primary"}`, primaryColor),
        opacity: poly.fillOpacity ?? 0.22
      },
      geometry: { type: "Polygon" as const, coordinates: [ring] }
    }
  })

  if (map.getSource("tact-polygons")) {
    ;(map.getSource("tact-polygons") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: polygonFeatures
    })
  } else if (polygonFeatures.length) {
    map.addSource("tact-polygons", {
      type: "geojson",
      data: { type: "FeatureCollection", features: polygonFeatures }
    })
    map.addLayer({
      id: "tact-polygons-fill",
      type: "fill",
      source: "tact-polygons",
      paint: { "fill-color": ["get", "color"], "fill-opacity": ["get", "opacity"] }
    })
    map.addLayer({
      id: "tact-polygons-outline",
      type: "line",
      source: "tact-polygons",
      paint: { "line-color": ["get", "color"], "line-width": 2 }
    })
  }

  // 2. Polylines
  const lineFeatures = props.polylines.map((line) => ({
    type: "Feature" as const,
    properties: {
      id: line.id,
      color: resolveCssColor(`--ui-${line.color ?? "primary"}`, primaryColor),
      width: line.width ?? 3
    },
    geometry: { type: "LineString" as const, coordinates: line.coordinates.map((c) => [...c]) }
  }))

  if (map.getSource("tact-polylines")) {
    ;(map.getSource("tact-polylines") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: lineFeatures
    })
  } else if (lineFeatures.length) {
    map.addSource("tact-polylines", {
      type: "geojson",
      data: { type: "FeatureCollection", features: lineFeatures }
    })
    map.addLayer({
      id: "tact-polylines-layer",
      type: "line",
      source: "tact-polylines",
      layout: { "line-join": "round", "line-cap": "round" },
      paint: { "line-color": ["get", "color"], "line-width": ["get", "width"] }
    })
  }

  // 3. Clustered markers (GeoJSON)
  if (!props.cluster) return
  const markerFeatures = props.markers.map((item) => ({
    type: "Feature" as const,
    properties: {
      id: item.id,
      title: item.title,
      description: item.description ?? "",
      color: resolveCssColor(`--ui-${item.color ?? "primary"}`, primaryColor)
    },
    geometry: { type: "Point" as const, coordinates: [item.lng, item.lat] }
  }))

  if (map.getSource("tact-clusters")) {
    ;(map.getSource("tact-clusters") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: markerFeatures
    })
    return
  }

  map.addSource("tact-clusters", {
    type: "geojson",
    data: { type: "FeatureCollection", features: markerFeatures },
    cluster: true,
    clusterMaxZoom: 14,
    clusterRadius: 48
  })

  map.addLayer({
    id: "tact-cluster-circles",
    type: "circle",
    source: "tact-clusters",
    filter: ["has", "point_count"],
    paint: {
      "circle-color": primaryColor,
      "circle-radius": ["step", ["get", "point_count"], 16, 10, 20, 30, 24],
      "circle-stroke-width": 2,
      "circle-stroke-color": surfaceColor
    }
  })

  map.addLayer({
    id: "tact-cluster-count",
    type: "symbol",
    source: "tact-clusters",
    filter: ["has", "point_count"],
    layout: {
      "text-field": "{point_count_abbreviated}",
      "text-size": 12
    },
    paint: { "text-color": surfaceColor }
  })

  map.addLayer({
    id: "tact-unclustered-point",
    type: "circle",
    source: "tact-clusters",
    filter: ["!", ["has", "point_count"]],
    paint: {
      "circle-color": ["get", "color"],
      "circle-radius": 8,
      "circle-stroke-width": 2,
      "circle-stroke-color": surfaceColor
    }
  })

  map.on("click", "tact-cluster-circles", async (e) => {
    const features = map.queryRenderedFeatures(e.point, { layers: ["tact-cluster-circles"] })
    const clusterId = features[0]?.properties?.cluster_id
    if (clusterId == null) return
    const src = map.getSource("tact-clusters") as GeoJSONSource
    const zoom = await src.getClusterExpansionZoom(Number(clusterId))
    const coords = (features[0]?.geometry as { coordinates?: [number, number] })?.coordinates
    if (coords) map.easeTo({ center: coords, zoom })
  })

  map.on("click", "tact-unclustered-point", (e) => {
    const feature = e.features?.[0]
    const id = String(feature?.properties?.id ?? "")
    const found = props.markers.find((m) => m.id === id)
    if (found) {
      selectedMarkerId.value = found.id
      emit("marker-click", found)
    }
  })
}

const syncMarkers = () => {
  clearMarkers()
  if (!mapInstance) return
  if (props.cluster) {
    syncShapesAndClusters()
    return
  }

  for (const item of props.markers) {
    const el = document.createElement("button")
    el.type = "button"
    el.className = "tact-map-pin"
    el.setAttribute("aria-label", item.title)
    el.setAttribute("title", item.title)
    el.dataset.markerId = item.id
    el.style.setProperty("--pin-tone", `var(--ui-${item.color ?? "primary"})`)

    const dot = document.createElement("span")
    dot.className = "tact-map-pin-dot"
    el.appendChild(dot)

    el.addEventListener("click", () => {
      selectedMarkerId.value = item.id
      emit("marker-click", item)
    })

    const popupContent = document.createElement("div")
    popupContent.className = "tact-map-popup-body"
    const titleEl = document.createElement("strong")
    titleEl.textContent = item.title
    popupContent.appendChild(titleEl)
    if (item.description) {
      const descEl = document.createElement("p")
      descEl.textContent = item.description
      popupContent.appendChild(descEl)
    }

    const popup = new Popup({
      offset: 18,
      closeButton: true,
      className: "tact-map-popup"
    }).setDOMContent(popupContent)

    const instance = new Marker({ element: el })
      .setLngLat([item.lng, item.lat])
      .setPopup(popup)
      .addTo(mapInstance)

    activeMarkers.push(instance)
  }
}

const handleZoomIn = () => mapInstance?.zoomIn({ duration: 220 })
const handleZoomOut = () => mapInstance?.zoomOut({ duration: 220 })
const handleRecenter = () => {
  mapInstance?.flyTo({
    center: [props.center[0], props.center[1]],
    zoom: props.zoom,
    duration: 420
  })
}

const handleSelectLayer = (layer: MapBasemapLayer) => {
  activeLayer.value = layer
}

const handleSelectLocation = (location: MapLocationResult) => {
  mapInstance?.flyTo({ center: [location.lng, location.lat], zoom: 13, duration: 500 })
  emit("select-location", location)
}

const handleGeolocate = () => {
  if (typeof navigator === "undefined" || !navigator.geolocation) return
  locating.value = true
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      locating.value = false
      const lng = pos.coords.longitude
      const lat = pos.coords.latitude
      emit("geolocate", { lng, lat })
      if (!mapInstance) return
      userLocationMarker?.remove()
      const el = document.createElement("span")
      el.className = "tact-map-user-dot"
      userLocationMarker = new Marker({ element: el }).setLngLat([lng, lat]).addTo(mapInstance)
      mapInstance.flyTo({ center: [lng, lat], zoom: 13, duration: 500 })
    },
    () => {
      locating.value = false
    },
    { enableHighAccuracy: true, timeout: 8000 }
  )
}

const handleFallbackMarkerClick = (marker: MapMarker) => {
  selectedMarkerId.value = marker.id
  emit("marker-click", marker)
}

onMounted(() => {
  detectScheme()
  if (typeof MutationObserver !== "undefined") {
    schemeObserver = new MutationObserver(detectScheme)
    const scope = rootRef.value?.closest("[data-ui-scope]")
    if (scope) {
      schemeObserver.observe(scope, { attributes: true, attributeFilter: ["class", "data-theme"] })
    }
    schemeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"]
    })
  }

  if (!containerRef.value || !hasWebGL()) {
    mapAvailable.value = false
    return
  }

  try {
    if (props.workerUrl) setWorkerUrl(props.workerUrl)
    const map = new MapLibreMap({
      container: containerRef.value,
      style: resolvedStyle.value,
      center: [props.center[0], props.center[1]],
      zoom: props.zoom,
      interactive: props.interactive,
      attributionControl: { compact: true }
    })
    mapInstance = map

    map.on("error", ({ error }) => {
      console.error(error)
      if (!/worker/i.test(error.message) || mapInstance !== map) return
      // Without the worker the map stays an empty box, a list of the markers is better
      console.error(
        "TactMap: the worker of MapLibre is missing, pass its address as `workerUrl`. With Vite: " +
          'import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"'
      )
      mapInstance = null
      mapAvailable.value = false
      void nextTick(() => map.remove())
    })

    map.on("load", () => {
      syncShapesAndClusters()
      syncMarkers()
      emit("load")
    })

    map.on("style.load", () => {
      syncShapesAndClusters()
      syncMarkers()
    })

    map.on("moveend", () => {
      const c = map.getCenter()
      emit("move", { center: [c.lng, c.lat], zoom: map.getZoom() })
    })
  } catch {
    mapAvailable.value = false
    mapInstance = null
  }
})

watch(resolvedStyle, (style) => {
  mapInstance?.setStyle(style)
})

watch(
  () => [props.markers, props.polylines, props.polygons, props.cluster] as const,
  () => {
    syncShapesAndClusters()
    syncMarkers()
  },
  { deep: true }
)

watch(
  () => [props.center[0], props.center[1], props.zoom] as const,
  ([lng, lat, zoom]) => {
    mapInstance?.jumpTo({ center: [lng, lat], zoom })
  }
)

onBeforeUnmount(() => {
  schemeObserver?.disconnect()
  schemeObserver = null
  clearMarkers()
  userLocationMarker?.remove()
  userLocationMarker = null
  mapInstance?.remove()
  mapInstance = null
})
</script>

<template>
  <div
    ref="rootRef"
    role="region"
    class="tact-map border-border-200 bg-surface-50 relative w-full min-w-0 overflow-hidden rounded-(--ui-card-radius) border"
    :aria-label="mapLabel"
    :style="{ height: props.height }"
    :data-scheme="isDark ? 'dark' : 'light'"
  >
    <div
      v-if="mapAvailable"
      ref="containerRef"
      class="size-full"
    />

    <div
      v-else
      class="flex size-full flex-col justify-between p-4"
      data-map-fallback
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <map-pin
            class="text-primary size-4"
            aria-hidden="true"
          />
          <span class="text-fg text-sm font-semibold">
            {{ mapLabel }}
          </span>
        </div>
        <tact-status-badge
          size="xxs"
          color="neutral"
          variant="soft"
          :label="`${props.center[1].toFixed(2)}, ${props.center[0].toFixed(2)} · z${props.zoom}`"
        />
      </div>

      <div
        v-if="props.markers.length"
        class="flex flex-wrap gap-2"
      >
        <button
          v-for="marker in props.markers"
          :key="marker.id"
          type="button"
          class="border-border-200 bg-surface hover:border-primary inline-flex cursor-pointer items-center gap-1.5 rounded-(--ui-radius-md) border px-2.5 py-1.5 text-xs font-medium text-fg shadow-1 transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
          :style="toneStyle(marker.color ?? 'primary')"
          :class="colorClasses[marker.color ?? 'primary']"
          @click="() => handleFallbackMarkerClick(marker)"
        >
          <span
            class="size-2 rounded-full bg-(--tone)"
            aria-hidden="true"
          />
          {{ marker.title }}
        </button>
      </div>

      <p
        v-if="selectedMarker?.description"
        class="text-fg-500 text-xs"
      >
        {{ selectedMarker.title }} — {{ selectedMarker.description }}
      </p>
    </div>

    <div
      v-if="props.searchable && mapAvailable"
      class="absolute start-3 top-3 z-10"
    >
      <map-search-bar @select="handleSelectLocation" />
    </div>

    <div
      v-if="props.showLayerSwitcher && mapAvailable"
      role="group"
      :aria-label="mapText?.mapLayer ?? 'Map layer'"
      class="border-border-200 bg-surface/95 absolute start-3 bottom-3 z-10 inline-flex items-center gap-0.5 rounded-(--ui-radius-md) border p-1 shadow-2 backdrop-blur-sm"
    >
      <layers
        class="text-fg-500 mx-1 size-3.5 shrink-0"
        aria-hidden="true"
      />
      <button
        v-for="opt in layerOptions"
        :key="opt.value"
        type="button"
        class="cursor-pointer rounded-(--ui-radius-sm) px-2 py-0.5 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
        :class="
          activeLayer === opt.value
            ? 'bg-primary-50 text-fg'
            : 'text-fg-500 hover:bg-surface-100 hover:text-fg'
        "
        @click="() => handleSelectLayer(opt.value)"
      >
        {{ opt.label }}
      </button>
    </div>

    <div
      v-if="props.showControls && mapAvailable"
      class="border-border-200 bg-surface/95 absolute end-3 top-3 z-10 flex flex-col gap-0.5 rounded-(--ui-radius-md) border p-1 shadow-2 backdrop-blur-sm"
    >
      <tact-button
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="Plus"
        :aria-label="mapText?.zoomIn ?? 'Zoom in'"
        :title="mapText?.zoomIn ?? 'Zoom in'"
        @click="handleZoomIn"
      />
      <tact-button
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="Minus"
        :aria-label="mapText?.zoomOut ?? 'Zoom out'"
        :title="mapText?.zoomOut ?? 'Zoom out'"
        @click="handleZoomOut"
      />
      <tact-button
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="LocateFixed"
        :aria-label="mapText?.recenter ?? 'Recenter map'"
        :title="mapText?.recenter ?? 'Recenter map'"
        @click="handleRecenter"
      />
      <tact-button
        v-if="props.showGeolocate"
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="Navigation"
        :loading="locating"
        :aria-label="mapText?.locateMe ?? 'Locate me'"
        :title="mapText?.locateMe ?? 'Locate me'"
        @click="handleGeolocate"
      />
    </div>
  </div>
</template>

<style scoped>
.tact-map :deep(.tact-map-pin) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 9999px;
  border: 2px solid var(--ui-surface);
  background: var(--pin-tone, var(--ui-primary));
  box-shadow: var(--ui-shadow-2);
  cursor: pointer;
  transition: transform var(--ui-dur-fast) var(--ui-ease);
}

.tact-map :deep(.tact-map-pin:hover),
.tact-map :deep(.tact-map-pin:focus-visible) {
  transform: scale(1.14);
  outline: 2px solid var(--ui-primary);
  outline-offset: 2px;
}

.tact-map :deep(.tact-map-pin-dot) {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: var(--ui-surface);
}

.tact-map :deep(.tact-map-user-dot) {
  display: block;
  width: 14px;
  height: 14px;
  border-radius: 9999px;
  background: var(--ui-info);
  border: 2px solid var(--ui-surface);
  box-shadow: 0 0 0 6px color-mix(in srgb, var(--ui-info) 28%, transparent);
}

.tact-map :deep(.tact-map-popup .maplibregl-popup-content) {
  background: var(--ui-surface);
  color: var(--ui-fg);
  border: 1px solid var(--ui-border-200);
  border-radius: var(--ui-dropdown-radius);
  box-shadow: var(--ui-shadow-3);
  padding: 10px 12px;
}

.tact-map :deep(.tact-map-popup .maplibregl-popup-tip) {
  border-top-color: var(--ui-surface);
  border-bottom-color: var(--ui-surface);
}

.tact-map :deep(.tact-map-popup-body strong) {
  display: block;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--ui-fg-900);
}

.tact-map :deep(.tact-map-popup-body p) {
  margin: 4px 0 0;
  font-size: 0.75rem;
  line-height: 1.4;
  color: var(--ui-fg-500);
}

.tact-map :deep(.maplibregl-popup-close-button) {
  color: var(--ui-fg-500);
  padding: 2px 6px;
}
</style>
