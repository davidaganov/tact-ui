import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { TactMap } from "../src/maps"

interface Source {
  data: { features: { properties: Record<string, unknown> }[] }
}
type Handler = (event: unknown) => void

/** The parts of MapLibre that hold what the component draws */
const fake = vi.hoisted(() => ({
  handlers: new Map<string, Handler[]>(),
  sources: {} as Record<string, Source>,
  layers: [] as { id: string }[]
}))
vi.mock("maplibre-gl", () => {
  const byId = (id: string) => fake.layers.findIndex((layer) => layer.id === id)
  class Chain {
    setLngLat = () => this
    setPopup = () => this
    setDOMContent = () => this
    addTo = () => this
    remove() {}
  }
  return {
    Map: class {
      on(name: string, ...rest: [string, Handler] | [Handler]) {
        const key = rest.length > 1 ? `${name} ${rest[0] as string}` : name
        fake.handlers.set(key, [...(fake.handlers.get(key) ?? []), rest.at(-1) as Handler])
      }
      getStyle = () => ({ sources: { ...fake.sources }, layers: [...fake.layers] })
      // As in `style.load`: the tiles are still on their way
      isStyleLoaded = () => false
      setStyle() {}
      getSource = (id: string) =>
        fake.sources[id] && {
          setData: (data: Source["data"]) => (fake.sources[id] = { data })
        }
      addSource = (id: string, source: Source) => (fake.sources[id] = source)
      removeSource = (id: string) => delete fake.sources[id]
      getLayer = (id: string) => fake.layers[byId(id)]
      addLayer = (layer: { id: string }, before?: string) =>
        fake.layers.splice(before ? byId(before) : fake.layers.length, 0, layer)
      removeLayer = (id: string) => fake.layers.splice(byId(id), 1)
      setPaintProperty() {}
      flyTo() {}
      remove() {}
    },
    Marker: Chain,
    Popup: Chain,
    setWorkerUrl: vi.fn()
  }
})
const send = (name: string, event: unknown = {}) => {
  for (const handler of fake.handlers.get(name) ?? []) handler(event)
}
/** MapLibre throws the old style away with everything that was drawn on it */
const loadStyle = () => {
  fake.sources = {}
  fake.layers = []
  send("style.load")
}
const drawn = () => fake.layers.map((layer) => layer.id)

const markers = [{ id: "m1", lng: 24, lat: 57, title: "Riga" }]

describe("TactMap", () => {
  beforeEach(() => {
    fake.handlers.clear()
    fake.sources = {}
    fake.layers = []
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as never)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it("lists the markers when the worker of MapLibre is missing", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    const wrapper = mount(TactMap, { props: { markers } })
    await flushPromises()
    expect(wrapper.find("[data-map-fallback]").exists()).toBe(false)

    send("error", { error: new Error("A tile is missing") })
    await flushPromises()
    expect(wrapper.find("[data-map-fallback]").exists()).toBe(false)

    send("error", { error: new Error("Worker failed to load.") })
    await flushPromises()
    expect(wrapper.find("[data-map-fallback]").text()).toContain("Riga")
    expect(log.mock.calls.at(-1)![0]).toContain("workerUrl")
  })

  it("draws lines and areas again on every new style", async () => {
    const line = [
      [24, 57],
      [25, 58]
    ] as [number, number][]
    const wrapper = mount(TactMap, {
      props: {
        polylines: [
          { id: "road", coordinates: line },
          { id: "plan", coordinates: line, dashed: true }
        ],
        polygons: [{ id: "area", coordinates: [...line, [24, 58]] }]
      }
    })
    loadStyle()
    const all = [
      "tact-polygons-fill",
      "tact-polygons-outline",
      "tact-polylines-layer",
      "tact-polylines-dashed"
    ]
    expect(drawn()).toEqual(all)
    const lines = fake.sources["tact-polylines"]!.data.features
    expect(lines.map((feature) => feature.properties.dashed)).toEqual([false, true])

    loadStyle()
    expect(drawn()).toEqual(all)

    await wrapper.setProps({ polygons: [] })
    expect(drawn()).toEqual(all.slice(2))
    wrapper.unmount()
  })

  it("reports a click on a point once and forgets the clusters when they are turned off", async () => {
    const wrapper = mount(TactMap, { props: { markers, cluster: true } })
    for (let style = 0; style < 3; style++) loadStyle()
    expect(drawn()).toContain("tact-unclustered-point")

    send("click tact-unclustered-point", { features: [{ properties: { id: "m1" } }] })
    expect(wrapper.emitted("marker-click")).toEqual([[markers[0]]])

    await wrapper.setProps({ cluster: false })
    expect(drawn()).toEqual([])
    expect(fake.sources).toEqual({})
    wrapper.unmount()
  })

  it("looks for an address only when asked to", async () => {
    const places = [{ display_name: "Riga, Latvia", lon: "24.1", lat: "56.9" }]
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(places) })
    vi.stubGlobal("fetch", fetch)
    const wrapper = mount(TactMap)
    await flushPromises()

    const form = wrapper.get('form[role="search"]')
    await form.get("input").setValue("Riga")
    await new Promise((resolve) => setTimeout(resolve, 500))
    expect(fetch).not.toHaveBeenCalled()

    await form.trigger("submit")
    await flushPromises()
    expect(fetch).toHaveBeenCalledOnce()
    await form.get('[role="option"]').trigger("click")
    expect(wrapper.emitted("select-location")![0]![0]).toMatchObject({ lng: 24.1, lat: 56.9 })
    expect(form.find('[role="option"]').exists()).toBe(false)

    places.length = 0
    await form.get("input").setValue("Nowhere")
    await form.trigger("submit")
    await flushPromises()
    expect(form.get('[role="status"]').text()).toBe("No results")
  })
})
