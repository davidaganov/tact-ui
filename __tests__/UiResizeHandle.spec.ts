import { mount } from "@vue/test-utils"
import { expect, it } from "vitest"
import TactResizeHandle from "../src/components/ui/TactResizeHandle.vue"

it("resizes along the handle axis with the keyboard and ignores input while disabled", async () => {
  const handle = mount(TactResizeHandle, { props: { orientation: "vertical" } })

  await handle.trigger("keydown", { key: "ArrowDown" })
  await handle.trigger("keydown", { key: "ArrowLeft" })
  await handle.trigger("keydown", { key: "ArrowRight", shiftKey: true })
  expect(handle.emitted("resize")).toEqual([[-10], [50]])
  expect(handle.emitted("resizeStart")).toHaveLength(2)
  expect(handle.emitted("resizeEnd")).toHaveLength(2)

  await handle.setProps({ disabled: true })
  await handle.trigger("keydown", { key: "ArrowRight" })
  expect(handle.attributes("tabindex")).toBeUndefined()
  expect(handle.emitted("resize")).toHaveLength(2)
})
