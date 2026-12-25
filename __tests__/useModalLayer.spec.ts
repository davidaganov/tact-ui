import { afterEach, describe, expect, it } from "vitest"
import { nextTick, ref } from "vue"
import { useModalLayer } from "../src/composables/useModalLayer"

describe("useModalLayer", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  const addPanel = (zIndex: number) => {
    const panel = document.createElement("div")
    panel.dataset.uiModal = ""
    panel.style.zIndex = String(zIndex)
    document.body.append(panel)
  }

  it("leaves the level to the token when no other modal is open", async () => {
    const open = ref(false)
    const layerStyle = useModalLayer(open)

    open.value = true
    await nextTick()
    expect(layerStyle.value).toBeUndefined()
  })

  it("goes above the highest modal and stays there while it closes", async () => {
    addPanel(60)
    addPanel(50)
    const open = ref(false)
    const layerStyle = useModalLayer(open)

    open.value = true
    await nextTick()
    expect(layerStyle.value).toEqual({ "--ui-z-layer": 61 })

    open.value = false
    await nextTick()
    expect(layerStyle.value).toEqual({ "--ui-z-layer": 61 })
  })

  it("forgets the level when it is opened again on its own", async () => {
    addPanel(60)
    const open = ref(true)
    const layerStyle = useModalLayer(open)
    expect(layerStyle.value).toEqual({ "--ui-z-layer": 61 })

    open.value = false
    await nextTick()
    document.body.innerHTML = ""
    open.value = true
    await nextTick()
    expect(layerStyle.value).toBeUndefined()
  })
})
