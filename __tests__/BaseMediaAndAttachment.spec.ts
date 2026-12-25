import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { h, nextTick } from "vue"
import {
  AppKitProvider,
  BaseAttachmentPreview,
  BaseImageItem,
  BaseImageManagerDialog,
  BaseImagesPanel,
  BaseUploadDropzone,
  isImageFile,
  type MediaManagerItem
} from "../src"

describe("isImageFile", () => {
  it("recognizes image mime types and extensions including avif", () => {
    expect(isImageFile("doc.bin", "image/webp")).toBe(true)
    expect(isImageFile("hero.avif")).toBe(true)
    expect(isImageFile("contract.pdf", "application/pdf")).toBe(false)
  })
})

describe("BaseImagesPanel, BaseImageItem, BaseUploadDropzone & BaseImageManagerDialog", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ""
    vi.restoreAllMocks()
  })

  it("resolves media URLs via AppKitProvider and supports undo countdown before removal", async () => {
    const items: MediaManagerItem[] = [{ name: "car.jpg", url: "cars/car.jpg" }]
    const onRemove = vi.fn()

    const wrapper = mount(AppKitProvider, {
      props: {
        resolveMediaUrl: (url: string) => `https://cdn.example.com/${url}`
      },
      slots: {
        default: () =>
          h(BaseImagesPanel, {
            items,
            onRemove
          })
      }
    })

    await flushPromises()
    const img = wrapper.find("img")
    expect(img.exists()).toBe(true)
    expect(img.attributes("src")).toBe("https://cdn.example.com/cars/car.jpg")

    const removeBtn = wrapper.find('button[aria-label="Remove"]')
    await removeBtn.trigger("click")

    const undoBtn = wrapper.find('button[aria-label="Click to undo"]')
    expect(undoBtn.exists()).toBe(true)

    await undoBtn.trigger("click")
    vi.advanceTimersByTime(4000)
    expect(onRemove).not.toHaveBeenCalled()

    await wrapper.find('button[aria-label="Remove"]').trigger("click")
    vi.advanceTimersByTime(3000)
    expect(onRemove).toHaveBeenCalledWith(items[0])
    wrapper.unmount()
  })

  it("keeps the undo countdown of other tiles when one removal is confirmed", async () => {
    const items: MediaManagerItem[] = [
      { name: "a.jpg", url: "cars/a.jpg" },
      { name: "b.jpg", url: "cars/b.jpg" },
      { name: "c.jpg", url: "cars/c.jpg" }
    ]
    const onRemove = vi.fn()

    const wrapper = mount(BaseImagesPanel, { props: { items, onRemove } })
    await flushPromises()

    // A tile that is counting down hides its Remove button, so the next free one is always first.
    const clickNextRemove = async () => {
      await wrapper.findAll('button[aria-label="Remove"]')[0]?.trigger("click")
    }

    // Start the three removals one second apart, as a user does with parallel deletes.
    await clickNextRemove()
    vi.advanceTimersByTime(1000)
    await clickNextRemove()
    vi.advanceTimersByTime(1000)
    await clickNextRemove()
    expect(wrapper.findAll('button[aria-label="Click to undo"]')).toHaveLength(3)

    // The first countdown ends; the parent drops that item and re-renders the list.
    vi.advanceTimersByTime(1000)
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onRemove).toHaveBeenLastCalledWith(items[0])
    await wrapper.setProps({ items: items.slice(1) })

    // The other two tiles must still be counting down.
    expect(wrapper.findAll('button[aria-label="Click to undo"]')).toHaveLength(2)

    vi.advanceTimersByTime(1000)
    expect(onRemove).toHaveBeenCalledTimes(2)
    expect(onRemove).toHaveBeenLastCalledWith(items[1])
    await wrapper.setProps({ items: items.slice(2) })
    expect(wrapper.findAll('button[aria-label="Click to undo"]')).toHaveLength(1)

    vi.advanceTimersByTime(1000)
    expect(onRemove).toHaveBeenCalledTimes(3)
    expect(onRemove).toHaveBeenLastCalledWith(items[2])
    wrapper.unmount()
  })

  it("supports grid layout, view mode, and item selection", async () => {
    const items: MediaManagerItem[] = [
      { fileName: "https://cdn.example.com/1.jpg", file: null },
      { fileName: "https://cdn.example.com/2.jpg", file: null }
    ]
    const onSelect = vi.fn()

    const editWrapper = mount(BaseImagesPanel, {
      props: {
        items,
        layout: "grid",
        columns: 4,
        itemHeight: 110,
        selectable: true,
        onSelect
      }
    })

    await flushPromises()
    expect(editWrapper.findAll(".grid").length).toBe(1)
    const cards = editWrapper.findAllComponents(BaseImageItem)
    expect(cards).toHaveLength(2)

    // The picture covers the whole card, so this is where people click
    await cards[1]!.get("img").trigger("click")
    expect(onSelect).toHaveBeenCalledWith(items[1], 1)
    expect(document.body.querySelector("[role='dialog']")).toBeNull()
    expect(cards.map((card) => card.get("[aria-pressed]").attributes("aria-pressed"))).toEqual([
      "false",
      "true"
    ])

    // The selection belongs to the item, not to its position
    await editWrapper.setProps({ items: items.slice(1) })
    expect(editWrapper.get("[aria-pressed]").attributes("aria-pressed")).toBe("true")

    const viewWrapper = mount(BaseImagesPanel, {
      props: {
        items,
        layout: "grid",
        mode: "view"
      }
    })
    await flushPromises()
    expect(viewWrapper.find('button[aria-label="Add"]').exists()).toBe(false)
    expect(viewWrapper.find('button[aria-label="Replace"]').exists()).toBe(false)
    expect(viewWrapper.find('button[aria-label="Remove"]').exists()).toBe(false)
    expect(viewWrapper.find('button[aria-label="Preview"]').exists()).toBe(true)

    editWrapper.unmount()
    viewWrapper.unmount()
  })

  it("confirms a pending removal when the dialog closes before the countdown ends", async () => {
    const items: MediaManagerItem[] = [{ name: "a.jpg", url: "https://example.com/a.jpg" }]
    const onRemove = vi.fn()
    const wrapper = mount(BaseImageManagerDialog, {
      attachTo: document.body,
      props: {
        items,
        modelValue: true,
        onRemove,
        "onUpdate:modelValue": (value: boolean) => wrapper.setProps({ modelValue: value })
      }
    })
    await flushPromises()
    document.body.querySelector<HTMLButtonElement>('button[aria-label="Remove"]')!.click()
    await nextTick()
    document.body.querySelector<HTMLButtonElement>('button[aria-label="Close"]')!.click()
    await nextTick()
    await vi.advanceTimersByTimeAsync(5000)

    expect(document.body.querySelector("[role='dialog']")).toBeNull()
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onRemove).toHaveBeenCalledWith(items[0])
    wrapper.unmount()
  })

  it("shows the file name when the media URL cannot be resolved", async () => {
    const wrapper = mount(AppKitProvider, {
      props: { resolveMediaUrl: () => Promise.reject(new Error("403")) },
      slots: { default: () => h(BaseImageItem, { item: { name: "car.jpg", url: "car.jpg" } }) }
    })
    expect(wrapper.find(".skeleton-shimmer").exists()).toBe(true)
    await flushPromises()
    expect(wrapper.find(".skeleton-shimmer").exists()).toBe(false)
    expect(wrapper.text()).toContain("car.jpg")
    wrapper.unmount()
  })

  it("renders local File object URLs and revokes them on unmount", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:local-preview")
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {})

    const localFile = new File(["img"], "local.png", { type: "image/png" })
    const wrapper = mount(BaseImageItem, {
      props: {
        item: { fileName: null, file: localFile, uploaded: false },
        height: 120
      }
    })

    await flushPromises()
    expect(wrapper.find("img").attributes("src")).toBe("blob:local-preview")

    wrapper.unmount()
    expect(revokeSpy).toHaveBeenCalledWith("blob:local-preview")
  })

  it("renders BaseUploadDropzone with custom slot and error", async () => {
    const wrapper = mount(BaseUploadDropzone, {
      props: {
        hasItems: true,
        isDragging: true,
        error: "Invalid format"
      },
      slots: {
        default: '<div class="dropzone-child" />'
      }
    })

    expect(wrapper.find(".dropzone-child").exists()).toBe(true)
    expect(wrapper.text()).toContain("Invalid format")
    await wrapper.find('button[aria-label="Add"]').trigger("click")
    expect(wrapper.emitted("add")).toHaveLength(1)
  })

  it("keeps BaseImageManagerDialog open when closing nested preview dialog", async () => {
    const wrapper = mount(BaseImageManagerDialog, {
      attachTo: document.body,
      props: {
        title: "Photos",
        items: [{ fileName: "https://example.com/photo.jpg", file: null, uploaded: true }]
      }
    })

    await flushPromises()
    expect(wrapper.text()).toContain("Image manager")
    expect(wrapper.text()).toContain("1")

    await wrapper.find("button").trigger("click")
    await nextTick()
    await flushPromises()

    expect(document.body.textContent).toContain("Photos")
    expect(document.body.querySelectorAll("[role='dialog'][data-state='open']").length).toBe(1)

    const previewImg = document.body.querySelector(
      "img[src='https://example.com/photo.jpg']"
    ) as HTMLImageElement | null
    expect(previewImg).not.toBeNull()
    previewImg!.click()
    await nextTick()

    expect(document.body.querySelectorAll("[role='dialog'][data-state='open']").length).toBe(2)

    const closeBtns = Array.from(
      document.body.querySelectorAll(
        "button[aria-label='Close'], button[aria-label='Close preview']"
      )
    ) as HTMLButtonElement[]
    expect(closeBtns.length).toBe(2)

    closeBtns[1]!.click()
    await nextTick()
    await nextTick()

    expect(document.body.textContent).toContain("Photos")
    expect(document.body.querySelectorAll("[role='dialog'][data-state='open']").length).toBe(1)

    wrapper.unmount()
  })
})

describe("BaseAttachmentPreview", () => {
  it("renders image thumbnail card and document pill with remove emit", async () => {
    const imageWrapper = mount(BaseAttachmentPreview, {
      props: {
        name: "photo.avif",
        url: "https://cdn.example.com/photo.avif",
        removable: true
      }
    })
    await nextTick()
    expect(imageWrapper.find("img").exists()).toBe(true)
    await imageWrapper.find('button[aria-label="Remove"]').trigger("click")
    expect(imageWrapper.emitted("remove")).toHaveLength(1)

    const docWrapper = mount(BaseAttachmentPreview, {
      props: {
        name: "terms.pdf",
        url: "https://cdn.example.com/terms.pdf",
        mimeType: "application/pdf",
        removable: true
      }
    })
    await nextTick()
    expect(docWrapper.find("img").exists()).toBe(false)
    expect(docWrapper.find("a").attributes("href")).toBe("https://cdn.example.com/terms.pdf")
    await docWrapper.find('button[aria-label="Remove"]').trigger("click")
    expect(docWrapper.emitted("remove")).toHaveLength(1)
    imageWrapper.unmount()
    docWrapper.unmount()
  })

  it("resolves protected and local previews and releases owned blob URLs", async () => {
    const resolveMediaUrl = vi.fn(async () => "blob:protected")
    const createUrl = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:local")
    const revokeUrl = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {})
    const localFile = new File(["photo"], "local", { type: "image/png" })
    const wrapper = mount(AppKitProvider, {
      props: { resolveMediaUrl },
      slots: {
        default: () =>
          h(BaseAttachmentPreview, {
            name: "protected",
            mimeType: "image/png",
            url: "/bff/protected"
          })
      }
    })

    await flushPromises()
    expect(resolveMediaUrl).toHaveBeenCalledWith("/bff/protected")
    expect(wrapper.find("img").attributes("src")).toBe("blob:protected")

    await wrapper.setProps({
      resolveMediaUrl: async () => "blob:updated"
    })
    await flushPromises()
    expect(revokeUrl).toHaveBeenCalledWith("blob:protected")
    expect(wrapper.find("img").attributes("src")).toBe("blob:updated")
    wrapper.unmount()
    expect(revokeUrl).toHaveBeenCalledWith("blob:updated")

    const local = mount(BaseAttachmentPreview, {
      props: { name: localFile.name, file: localFile }
    })
    await nextTick()
    expect(createUrl).toHaveBeenCalledWith(localFile)
    expect(local.find("img").attributes("src")).toBe("blob:local")
    local.unmount()
    expect(revokeUrl).toHaveBeenCalledWith("blob:local")
    createUrl.mockRestore()
    revokeUrl.mockRestore()
  })
})
