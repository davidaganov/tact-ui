import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { defineComponent, nextTick, ref } from "vue"
import { isPendingMediaItem, type MediaManagerFile, useMediaUpload } from "../src"

const dialogHandlers = vi.hoisted(() => [] as ((files: File[]) => void)[])

vi.mock("@vueuse/core", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useFileDialog: () => ({
    open: vi.fn(),
    onChange: (handler: (files: File[]) => void) => dialogHandlers.push(handler)
  })
}))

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

  const image = (name: string) => new File([name], name, { type: "image/png" })
  const setup = (
    initial: MediaManagerFile[],
    upload: (file: File) => Promise<MediaManagerFile>,
    maxFiles?: number
  ) => {
    const model = ref(initial)
    let api!: ReturnType<typeof useMediaUpload<MediaManagerFile>>
    const wrapper = mount(
      defineComponent({
        setup() {
          api = useMediaUpload<MediaManagerFile>({
            modelValue: model,
            multiple: true,
            maxFiles,
            accept: "image/*",
            dragAcceptTypes: ["image/*"],
            disabled: false,
            // New objects on purpose: an app usually maps its own records here
            parseModelValue: (value) => (value as MediaManagerFile[]).map((item) => ({ ...item })),
            validateFile: (file) => (file.name.startsWith("bad") ? "Invalid file" : null),
            upload,
            onUpdate: (next) => {
              model.value = next as MediaManagerFile[]
            }
          })
          return () => null
        }
      })
    )
    const names = () => model.value.map((item) => item.name)
    const replace = async (index: number, file: File) => {
      api.handleEdit(api.items.value[index]!)
      dialogHandlers.at(-1)!([file])
      await flushPromises()
    }
    const drop = async (files: File[]) => {
      api.handleDrag.drop({
        preventDefault: vi.fn(),
        dataTransfer: { files }
      } as unknown as DragEvent)
      await flushPromises()
    }
    return { api, model, names, replace, drop, wrapper }
  }
  const saved = () => [
    { name: "a.png", url: "/a.png" },
    { name: "b.png", url: "/b.png" }
  ]

  it("keeps the original file when its replacement fails", async () => {
    const { api, names, replace, wrapper } = setup(saved(), () => Promise.reject(new Error("500")))
    await replace(0, image("new.png"))
    expect(api.items.value.map((item) => item.name)).toEqual(["new.png", "b.png"])

    api.removeItem(api.items.value[1]!)
    await nextTick()
    expect(names()).toEqual(["a.png"])
    expect(api.items.value.map((item) => item.name)).toEqual(["new.png"])

    api.removeItem(api.items.value[0]!)
    await nextTick()
    expect(api.items.value.map((item) => item.name)).toEqual(["a.png"])
    expect(names()).toEqual(["a.png"])
    wrapper.unmount()
  })

  it("swaps the original once a retried replacement is uploaded", async () => {
    const upload = vi
      .fn<(file: File) => Promise<MediaManagerFile>>()
      .mockRejectedValueOnce(new Error("500"))
      .mockImplementation(async (file) => ({ name: file.name, url: `/${file.name}` }))
    const { api, names, replace, wrapper } = setup(saved(), upload)

    await replace(0, image("first.png"))
    expect(names()).toEqual(["a.png", "b.png"])
    await replace(0, image("second.png"))
    expect(names()).toEqual(["second.png", "b.png"])
    expect(api.items.value.some(isPendingMediaItem)).toBe(false)
    wrapper.unmount()
  })

  it("replaces the right one of two equal pictures", async () => {
    const twice = [
      { name: "a.png", url: "/a.png" },
      { name: "copy.png", url: "/a.png" }
    ]
    const { api, model, replace, wrapper } = setup(twice, () => Promise.reject(new Error("500")))
    await replace(1, image("new.png"))
    model.value = [...model.value]
    await nextTick()
    expect(api.items.value.map((item) => item.name)).toEqual(["a.png", "new.png"])
    wrapper.unmount()
  })

  it("does not bring back an original that the parent has removed", async () => {
    const { api, model, names, replace, wrapper } = setup(saved(), () =>
      Promise.reject(new Error("500"))
    )
    await replace(0, image("new.png"))
    model.value = [{ name: "b.png", url: "/b.png" }]
    await nextTick()
    expect(api.items.value.map((item) => item.name)).toEqual(["new.png", "b.png"])

    api.removeItem(api.items.value[1]!)
    await nextTick()
    expect(names()).toEqual([])
    wrapper.unmount()
  })

  it("reports the first problem of a batch and still adds the valid files", async () => {
    const upload = async (file: File) => ({ name: file.name })
    const { api, names, drop, wrapper } = setup([], upload, 2)

    await drop([image("bad.png"), image("one.png")])
    expect(api.errorMessage.value).toBe("Invalid file")
    expect(names()).toEqual(["one.png"])

    await drop([image("two.png"), image("three.png")])
    expect(api.errorMessage.value).toBe("Maximum number of files: 2")
    expect(names()).toEqual(["one.png", "two.png"])

    api.removeItem(api.items.value[0]!)
    await nextTick()
    await drop([image("four.png")])
    expect(api.errorMessage.value).toBeNull()
    wrapper.unmount()
  })
})
