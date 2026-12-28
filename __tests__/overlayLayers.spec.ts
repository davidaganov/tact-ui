import { flushPromises, mount } from "@vue/test-utils"
import { readdirSync, readFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { defineComponent, nextTick, ref } from "vue"
import { DialogTitle } from "reka-ui"
import {
  createToast,
  TactCommandPalette,
  TactDialog,
  TactDrawer,
  TactPhoneInput,
  TactSelect,
  TactToastContainer
} from "../src"

const srcDir = resolve(import.meta.dirname, "../src")
const tokens = readFileSync(join(srcDir, "styles/tokens.css"), "utf8")
const layer = (name: string) =>
  Number(new RegExp(`--ui-z-${name}: (\\d+);`).exec(tokens)?.[1] ?? Number.NaN)

const components = readdirSync(join(srcDir, "components"), { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".vue"))
  .map((file) => ({ file, source: readFileSync(join(srcDir, "components", file), "utf8") }))
  .filter(({ source }) =>
    /<(popover|dropdown-menu|context-menu|menubar|navigation-menu|select|date-picker|hover-card|tooltip|dialog)-content\b/.test(
      source
    )
  )
const modals = components.filter(({ source }) => source.includes("<dialog-content"))
const popups = components.filter((component) => !modals.includes(component))
/** A token, or a level above the modals that are open already, see `useModalLayer` */
const MODAL_LAYER = /\bz-\[max\(var\(--ui-z-[a-z]+\),var\(--ui-z-layer,0\)\)\]/g

const settle = async () => {
  await flushPromises()
  await new Promise((done) => setTimeout(done, 5))
}

const press = async (target: Element) => {
  target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }))
  await settle()
}

const labels = {
  title: "Search",
  description: "",
  placeholder: "",
  clear: "",
  noResultsTitle: "",
  noResultsDescription: "",
  hintNavigate: "",
  hintSelect: "",
  hintClose: "",
  itemSingular: "",
  itemPlural: ""
}

afterEach(() => {
  document.body.innerHTML = ""
})

describe("overlay layers", () => {
  it("stacks popups above modals, then toasts, then tooltips", () => {
    const order = ["drawer", "modal", "preview", "popover", "toast", "tooltip"].map(layer)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(new Set(order).size).toBe(order.length)
    expect(layer("dropdown")).toBe(layer("popover"))
  })

  it("takes the layer of every popup and modal from the tokens", () => {
    expect(popups.length).toBeGreaterThan(10)
    for (const { file, source } of popups) {
      expect(source, file).toContain("z-(--ui-z-")
    }
    for (const { file, source } of components) {
      expect(source.replace(MODAL_LAYER, ""), file).not.toMatch(/\bz-(?:[4-9]\d|\d{3,}|\[)/)
    }
  })

  // Modals do it in `useModalLayer`
  it("lets a tap outside close every popup on an iPhone", () => {
    for (const { file, source } of popups) {
      expect(source, file).toMatch(/initFocusModality\(\)|="initFocusModality"/)
    }
  })

  it("lets every modal go above the ones that are open already", () => {
    expect(modals.length).toBeGreaterThan(2)
    for (const { file, source } of modals) {
      expect(source, file).toMatch(MODAL_LAYER)
      expect(source, file).not.toContain("z-(--ui-z-")
      expect(source, file).toContain("useModalLayer(")
      expect(source, file).toContain("data-ui-modal")
    }
  })

  it.each([
    ["TactSelect", TactSelect, { options: [{ value: "a", label: "A" }] }, '[role="combobox"]'],
    ["TactPhoneInput", TactPhoneInput, { options: [{ value: "de", display: "+49" }] }, "button"]
  ] as const)("does not clip the %s list by the dialog", async (_name, field, props, trigger) => {
    const wrapper = mount(
      defineComponent({
        components: { TactDialog, DialogTitle },
        setup: () => ({ field, props }),
        template: `<tact-dialog :model-value="true" test-id="dialog">
          <dialog-title>Edit</dialog-title><component :is="field" v-bind="props" />
        </tact-dialog>`
      }),
      { attachTo: document.body }
    )
    await settle()
    const dialog = document.querySelector('[data-testid="dialog"]')!
    const button = dialog.querySelector<HTMLElement>(trigger)!
    button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }))
    button.click()
    await settle()

    const popup = document.querySelector("[data-reka-popper-content-wrapper]")
    expect(popup).not.toBeNull()
    expect(dialog.contains(popup)).toBe(false)
    wrapper.unmount()
  })
})

describe("toasts over an open modal", () => {
  const modals = {
    TactDialog: `<tact-dialog v-model="open"><dialog-title>Edit</dialog-title></tact-dialog>`,
    TactDrawer: `<tact-drawer v-model="open" title="Edit" />`,
    TactCommandPalette: `<tact-command-palette v-model:open="open" query="" :selected-index="0"
      :items="[]" :grouped-items="[]" :labels="labels" />`
  }

  it.each(Object.entries(modals))("%s ignores toast clicks", async (_name, template) => {
    const open = ref(true)
    const toast = createToast()
    const wrapper = mount(
      defineComponent({
        components: {
          TactCommandPalette,
          TactDrawer,
          TactToastContainer,
          DialogTitle,
          TactDialog
        },
        setup: () => ({ open, labels }),
        template: `<div>${template}<tact-toast-container /></div>`
      }),
      { attachTo: document.body, global: { plugins: [toast] } }
    )
    toast.info("Saved", { timeout: 0 })
    await nextTick()
    await settle()

    await press(document.querySelector('[data-toast-id] button[aria-label="Close"]')!)
    expect(open.value).toBe(true)

    await press(document.body)
    expect(open.value).toBe(false)
    wrapper.unmount()
  })
})
