import { mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { createSSRApp, h } from "vue"
import { renderToString } from "vue/server-renderer"
import { TactProvider } from "../src"
import { registerModelViewer, TactModelViewer } from "../src/3d"
import { resetModelViewerRegistrationForTests } from "../src/3d/register"

afterEach(() => {
  resetModelViewerRegistrationForTests()
  vi.restoreAllMocks()
})

describe("tact-ui/3d", () => {
  it("renders a deterministic fixed-height poster shell during SSR without registering custom elements", async () => {
    const render = () =>
      renderToString(
        createSSRApp({
          render: () =>
            h(TactProvider, null, {
              default: () =>
                h(TactModelViewer, {
                  src: "/models/chair.glb",
                  poster: "/models/chair.png",
                  alt: "Office chair",
                  height: 360
                })
            })
        })
      )
    const html = await render()
    expect(html).toContain("data-ui-model-viewer")
    expect(html).toContain("height:360px")
    expect(html).toContain("/models/chair.png")
    expect(html).not.toContain("<model-viewer")
    expect(await render()).toBe(html)
  })

  it("shares one registration Promise across concurrent mounts", async () => {
    let defined = false
    vi.spyOn(customElements, "get").mockImplementation(() =>
      defined ? (HTMLElement as unknown as CustomElementConstructor) : undefined
    )
    const loader = vi.fn().mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 15))
      defined = true
    })

    const [a, b] = await Promise.all([registerModelViewer(loader), registerModelViewer(loader)])
    expect(a).toBe(true)
    expect(b).toBe(true)
    expect(loader).toHaveBeenCalledTimes(1)
  })

  it("falls back to poster and emits webgl-unavailable when WebGL is absent", async () => {
    const onError = vi.fn()
    const wrapper = mount(TactProvider, {
      slots: {
        default: () =>
          h(TactModelViewer, {
            src: "/models/cube.glb",
            poster: "/poster.png",
            lazy: false,
            onError
          })
      }
    })
    await new Promise((r) => setTimeout(r, 20))
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: "webgl-unavailable" }))
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it("revokes owned object URLs for File/Blob sources and leaves string URLs untouched", () => {
    const createSpy = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:model-1")
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {})

    const blob = new Blob([new Uint8Array([0x67, 0x6c, 0x54, 0x46])], {
      type: "model/gltf-binary"
    })
    const w1 = mount(TactProvider, {
      slots: { default: () => h(TactModelViewer, { src: blob }) }
    })
    expect(createSpy).toHaveBeenCalledTimes(1)
    w1.unmount()
    expect(revokeSpy).toHaveBeenCalledWith("blob:model-1")

    revokeSpy.mockClear()
    const w2 = mount(TactProvider, {
      slots: { default: () => h(TactModelViewer, { src: "./scene/model.gltf" }) }
    })
    w2.unmount()
    expect(revokeSpy).not.toHaveBeenCalled()
  })
})
