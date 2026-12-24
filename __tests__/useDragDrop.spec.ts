import { describe, expect, it, vi } from "vitest"
import { ref } from "vue"
import { useDragDrop } from "../src"

const makeDragEvent = (
  overrides: Partial<DragEvent> & { items?: DataTransferItem[]; files?: File[] }
) => {
  const items = overrides.items ?? []
  const files = overrides.files ?? []
  return {
    preventDefault: vi.fn(),
    dataTransfer: {
      items: {
        ...items,
        length: items.length,
        [Symbol.iterator]: function* () {
          yield* items
        }
      },
      files
    },
    ...overrides
  } as unknown as DragEvent
}

describe("useDragDrop", () => {
  it("tracks drag enter/leave, clamps counter, and filters dropped files by MIME", () => {
    const onDrop = vi.fn()
    const disabled = ref(false)
    const { dragState, handleDrag } = useDragDrop({
      allowedTypes: () => ["image/*"],
      disabled: () => disabled.value,
      onDrop
    })

    const imageItem = { type: "image/png", kind: "file" } as DataTransferItem
    handleDrag.enter(makeDragEvent({ items: [imageItem] }))
    expect(dragState.value.isDragging).toBe(true)

    handleDrag.leave(makeDragEvent({ items: [imageItem] }))
    handleDrag.leave(makeDragEvent({ items: [imageItem] }))
    expect(dragState.value.isDragging).toBe(false)
    expect(dragState.value.counter).toBe(0)

    const image = new File(["x"], "a.png", { type: "image/png" })
    const text = new File(["x"], "a.txt", { type: "text/plain" })
    handleDrag.drop(makeDragEvent({ files: [image, text] }))
    expect(onDrop).toHaveBeenCalledWith([image])
  })

  it("ignores drag and drop when disabled", () => {
    const onDrop = vi.fn()
    const disabled = ref(true)
    const { dragState, handleDrag } = useDragDrop({
      allowedTypes: ["image/*"],
      disabled,
      onDrop
    })

    const imageItem = { type: "image/png", kind: "file" } as DataTransferItem
    handleDrag.enter(makeDragEvent({ items: [imageItem] }))
    expect(dragState.value.isDragging).toBe(false)

    handleDrag.drop(makeDragEvent({ files: [new File(["x"], "a.png", { type: "image/png" })] }))
    expect(onDrop).not.toHaveBeenCalled()
  })
})
