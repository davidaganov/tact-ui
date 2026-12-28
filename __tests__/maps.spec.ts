import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { TactMap } from "../src/maps"

const handlers = vi.hoisted(() => new Map<string, (event: unknown) => void>())
vi.mock("maplibre-gl", () => ({
  Map: class {
    on(name: string, handler: (event: unknown) => void) {
      handlers.set(name, handler)
    }
    flyTo() {}
    remove() {}
  },
  Marker: class {},
  Popup: class {},
  setWorkerUrl: vi.fn()
}))

const markers = [{ id: "m1", lng: 24, lat: 57, title: "Riga" }]

describe("TactMap", () => {
  beforeEach(() => {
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

    handlers.get("error")!({ error: new Error("A tile is missing") })
    await flushPromises()
    expect(wrapper.find("[data-map-fallback]").exists()).toBe(false)

    handlers.get("error")!({ error: new Error("Worker failed to load.") })
    await flushPromises()
    expect(wrapper.find("[data-map-fallback]").text()).toContain("Riga")
    expect(log.mock.calls.at(-1)![0]).toContain("workerUrl")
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
