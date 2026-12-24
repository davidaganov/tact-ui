import { mount } from "@vue/test-utils"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { defineComponent, nextTick, ref } from "vue"
import { isPendingMediaItem, type MediaManagerFile, useMediaUpload } from "../src"

describe("useMediaUpload", () => {
  let blobCounter = 0

  beforeEach(() => {
    blobCounter = 0
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:mock-${++blobCounter}`)
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each(["one.png", "two.png"])("keeps selection order when %s uploads first", async (first) => {
    const model = ref<MediaManagerFile[]>([])
    const onUpdate = vi.fn((next: MediaManagerFile | MediaManagerFile[] | null) => {
      model.value = Array.isArray(next) ? next : next ? [next] : []
    })

    const pending = new Map<string, (value: MediaManagerFile) => void>()
    const upload = vi.fn(
      (file: File) =>
        new Promise<MediaManagerFile>((resolve) => {
          pending.set(file.name, resolve)
        })
    )

    let api!: ReturnType<typeof useMediaUpload<MediaManagerFile>>

    const Host = defineComponent({
      setup() {
        api = useMediaUpload<MediaManagerFile>({
          modelValue: model,
          multiple: true,
          maxFiles: 2,
          accept: "image/*",
          dragAcceptTypes: ["image/*"],
          disabled: false,
          parseModelValue: (val) => (Array.isArray(val) ? (val as MediaManagerFile[]) : []),
          validateFile: (file) => (file.name.endsWith(".bad") ? "Invalid file" : null),
          upload,
          uploadErrorFallback: "Fallback error",
          onUpdate
        })
        return {}
      },
      template: "<div />"
    })

    const wrapper = mount(Host)

    const f1 = new File(["1"], "one.png", { type: "image/png" })
    const f2 = new File(["2"], "two.png", { type: "image/png" })
    const f3 = new File(["3"], "three.png", { type: "image/png" })

    api.handleDrag.drop({
      preventDefault: vi.fn(),
      dataTransfer: { files: [f1, f2, f3] }
    } as unknown as DragEvent)

    expect(upload).toHaveBeenCalledTimes(2)
    expect(api.canAddMore.value).toBe(false)

    pending.get(first)!({ name: first })
    await Promise.resolve()
    await nextTick()
    expect(model.value.map((item) => item.name)).toEqual([first])
    expect(api.items.value.map((item) => item.name)).toEqual(["one.png", "two.png"])
    expect(api.items.value.map(isPendingMediaItem)).toEqual([
      first !== "one.png",
      first !== "two.png"
    ])

    const second = first === "one.png" ? "two.png" : "one.png"
    pending.get(second)!({ name: second })
    await Promise.resolve()
    await nextTick()

    expect(api.items.value).toHaveLength(2)
    expect(model.value.map((m) => m.name)).toEqual(["one.png", "two.png"])

    wrapper.unmount()
  })

  it("supports deferred local items when autoUpload is false", () => {
    interface LocalFile {
      fileName: string | null
      file: File | null
      uploaded?: boolean
    }

    const model = ref<LocalFile[]>([])
    let api!: ReturnType<typeof useMediaUpload<LocalFile>>

    const Host = defineComponent({
      setup() {
        api = useMediaUpload<LocalFile>({
          modelValue: model,
          multiple: true,
          autoUpload: false,
          accept: "image/*",
          dragAcceptTypes: ["image/*"],
          disabled: false,
          parseModelValue: (val) => (Array.isArray(val) ? (val as LocalFile[]) : []),
          validateFile: () => null,
          createLocalItem: (file) => ({ fileName: null, file, uploaded: false }),
          onUpdate: (next) => {
            model.value = Array.isArray(next) ? next : next ? [next] : []
          }
        })
        return {}
      },
      template: "<div />"
    })

    const wrapper = mount(Host)
    const file = new File(["img"], "draft.png", { type: "image/png" })

    api.handleDrag.drop({
      preventDefault: vi.fn(),
      dataTransfer: { files: [file] }
    } as unknown as DragEvent)

    expect(model.value).toHaveLength(1)
    expect(model.value[0]?.file).toStrictEqual(file)
    expect(model.value[0]?.uploaded).toBe(false)

    api.removeItem(api.items.value[0]!)
    expect(model.value).toHaveLength(0)

    wrapper.unmount()
  })

  it("does not update the model when an upload finishes after unmount", async () => {
    const model = ref<MediaManagerFile[]>([])
    const onUpdate = vi.fn()
    let finishUpload!: (file: MediaManagerFile) => void
    let api!: ReturnType<typeof useMediaUpload<MediaManagerFile>>

    const Host = defineComponent({
      setup() {
        api = useMediaUpload<MediaManagerFile>({
          modelValue: model,
          multiple: true,
          accept: "image/*",
          dragAcceptTypes: ["image/*"],
          disabled: false,
          parseModelValue: (value) => (Array.isArray(value) ? value : []),
          validateFile: () => null,
          upload: () =>
            new Promise((resolve) => {
              finishUpload = resolve
            }),
          onUpdate
        })
        return {}
      },
      template: "<div />"
    })

    const wrapper = mount(Host)
    api.handleDrag.drop({
      preventDefault: vi.fn(),
      dataTransfer: { files: [new File(["image"], "image.png", { type: "image/png" })] }
    } as unknown as DragEvent)

    wrapper.unmount()
    finishUpload({ name: "image.png" })
    await Promise.resolve()

    expect(onUpdate).not.toHaveBeenCalled()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-1")
  })
})
