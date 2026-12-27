import { expect, test } from "@playwright/test"
import { build } from "esbuild"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { runInNewContext } from "node:vm"
import type { Kit } from "../figma/schema"

test("Figma export downloads a theme and a configurable kit compatible with the plugin", async ({
  page
}) => {
  test.setTimeout(180000)
  await page.goto("/#/themes")
  await page.getByTestId("studio-accent").fill("#28559f")
  await page.getByTestId("studio-accent").press("Tab")
  await page.getByTestId("studio-figma").click()
  await expect(page.getByTestId("studio-figma-workspace")).toBeVisible()

  const download = async (selector: string) => {
    const [file] = await Promise.all([
      Promise.race([
        page.waitForEvent("download", { timeout: 60000 }),
        page
          .getByTestId("studio-figma-error")
          .waitFor({ timeout: 60000 })
          .then(async () => {
            throw Error(await page.getByTestId("studio-figma-error").innerText())
          })
      ]),
      page.locator(selector).click()
    ])
    return readFile(await file.path())
  }

  const kit: Kit = JSON.parse(String(await download('[data-testid="studio-figma-download"]')))
  expect(kit.previews).toEqual({})
  expect(kit.previews?.ToastContainer).toBeUndefined()
  expect(kit.previews?.ConfirmDialog).toBeUndefined()
  expect(kit.colors.primary[0].r).toBeCloseTo(40 / 255)
  expect(kit.colors.bg[0]).not.toEqual(kit.colors.bg[1])
  expect(kit.numbers["button-height-md"]).toBeGreaterThan(0)
  expect(kit.shadows["button-shadow"]).toBeDefined()

  const figmaDir = resolve(import.meta.dirname, "../figma")
  const bundle = await build({
    entryPoints: [resolve(figmaDir, "main.ts")],
    bundle: true,
    write: false,
    target: "es2017",
    format: "iife"
  })
  const uiHtml = await readFile(resolve(figmaDir, "ui.html"), "utf8")

  const sets: string[][] = []
  const messages: string[] = []
  const noop = () => {}
  const node = () => ({
    children: [] as unknown[],
    resizeWithoutConstraints: noop,
    lockAspectRatio: noop,
    addComponentProperty: () => "Label#1",
    setReactionsAsync: noop,
    createInstance: node,
    componentProperties: { "Label#1": "Continue" },
    setProperties: noop,
    width: 100,
    height: 40,
    remove: noop,
    clone: node,
    findAll: () => [],
    findOne: noop,
    setPluginData: noop,
    appendChild(child: unknown) {
      this.children.push(child)
    },
    resize: noop,
    setTextStyleIdAsync: noop,
    setEffectStyleIdAsync: noop,
    setBoundVariable(_: string, v: unknown) {
      expect(v).toBeTruthy()
    }
  })
  const ui = {
    onmessage: async (_kit: Kit) => {},
    postMessage: (message: string) => messages.push(message)
  }
  const figma = {
    ui,
    showUI: noop,
    closePlugin: (message: string) => messages.push(message),
    listAvailableFontsAsync: () => [],
    loadFontAsync: noop,
    createSection: node,
    createFrame: node,
    createComponent: node,
    createRectangle: node,
    createEllipse: node,
    createStar: node,
    createVector: node,
    createNodeFromSvg: node,
    createText: node,
    createTextStyle: node,
    createEffectStyle: node,
    currentPage: { children: [] },
    viewport: { center: { x: 0, y: 0 }, scrollAndZoomIntoView: noop },
    variables: {
      createVariableCollection: () => ({
        renameMode: noop,
        defaultModeId: "day",
        addMode: () => "night",
        remove: noop
      }),
      createVariable: () => ({ setValueForMode: noop }),
      setBoundVariableForEffect: (effect: unknown, _field: string, v: unknown) => {
        expect(v).toBeTruthy()
        return effect
      },
      setBoundVariableForPaint: (paint: unknown, _field: string, v: unknown) => {
        expect(v).toBeTruthy()
        return paint
      }
    },
    combineAsVariants: (nodes: { name: string }[]) => {
      sets.push(nodes.map((n) => n.name))
      return node()
    }
  }
  runInNewContext(bundle.outputFiles[0].text, { figma, __html__: uiHtml })
  await ui.onmessage({ ...kit, version: 0 } as unknown as Kit)
  expect(messages.pop()).toContain("Invalid")
  await ui.onmessage(kit)
  expect(messages.pop()).toContain("Light + Dark")
  expect(sets.length).toBeGreaterThan(0)
  expect(Object.keys(kit.plan!.groups)).toContain("Button")
  expect(Object.keys(kit.plan!.groups)).toContain("BarChart")
  expect(Object.keys(kit.plan!.groups)).toContain("RichEditor")
  expect(Object.keys(kit.plan!.groups)).toContain("DataGrid")
  expect(Object.keys(kit.plan!.groups)).toContain("KanbanBoard")
  expect(Object.keys(kit.plan!.groups)).toContain("Map")
  expect(Object.keys(kit.plan!.groups)).toContain("Scheduler")
  expect(Object.keys(kit.plan!.groups)).not.toContain("ChartCanvas")
  expect(Object.keys(kit.plan!.groups)).not.toContain("AppShell")
  expect(Object.keys(kit.plan!.groups)).not.toContain("Container")
  expect(Object.keys(kit.plan!.groups)).not.toContain("LoadingScreen")

  await expect(page.getByRole("button", { name: /^Charts\b/ })).toBeEnabled()
  await expect(page.getByRole("button", { name: /^Kanban\b/ })).toBeEnabled()

  await page.getByRole("button", { name: "Clear", exact: true }).first().click()
  await page.getByRole("textbox", { name: "Search components" }).fill("DataGrid")
  await page.getByRole("checkbox", { name: "DataGrid", exact: true }).click()
  const gridSubset: Kit = JSON.parse(
    String(await download('[data-testid="studio-figma-download"]'))
  )
  expect(Object.keys(gridSubset.plan!.groups)).toEqual(["DataGrid"])
  await ui.onmessage(gridSubset)
  expect(messages.pop()).toContain("Created")

  await page.getByRole("checkbox", { name: "DataGrid", exact: true }).click()
  await page.getByRole("textbox", { name: "Search components" }).fill("FormField")
  await page.getByRole("checkbox", { name: "FormField", exact: true }).click()
  const subset: Kit = JSON.parse(String(await download('[data-testid="studio-figma-download"]')))
  expect(Object.keys(subset.plan!.groups).sort()).toEqual(["FormField", "Input"])
  expect(subset.previews).toEqual({})
  await ui.onmessage(subset)
  expect(messages.pop()).toContain("Created")
})
